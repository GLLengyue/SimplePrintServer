#!/usr/bin/env python3
# -*- coding: utf-8 -*-

import cups
import os
from typing import Dict, List, Optional

class PrinterManager:
    """打印机管理类，封装CUPS打印功能"""
    
    def __init__(self):
        """初始化CUPS连接"""
        try:
            self.conn = cups.Connection()
        except Exception as e:
            print(f"连接CUPS服务失败: {e}")
            self.conn = None
    
    def get_printers(self) -> List[Dict]:
        """获取所有可用打印机"""
        if not self.conn:
            return []
        
        try:
            printers = self.conn.getPrinters()
            printer_list = []
            default_printer = None
            
            # 获取默认打印机
            try:
                default_printer = self.conn.getDefault()
            except:
                pass
            
            for name, info in printers.items():
                printer_list.append({
                    'name': name,
                    'description': info.get('printer-info', name),
                    'state': info.get('printer-state-message', 'Unknown'),
                    'location': info.get('printer-location', ''),
                    'is_default': name == default_printer
                })
            
            # 如果没有默认打印机，将第一个设为默认
            if not default_printer and printer_list:
                printer_list[0]['is_default'] = True
            
            return printer_list
        except Exception as e:
            print(f"获取打印机列表失败: {e}")
            return []
    
    def get_default_printer(self) -> Optional[str]:
        """获取默认打印机名称"""
        if not self.conn:
            return None
        
        try:
            return self.conn.getDefault()
        except:
            # 如果没有默认打印机，返回第一个可用的
            printers = self.get_printers()
            if printers:
                return printers[0]['name']
            return None
    
    def print_file(self, file_path: str, settings: Dict) -> int:
        """
        打印文件
        
        Args:
            file_path: PDF文件路径
            settings: 打印设置字典
                - copies: 份数 (int)
                - duplex: 双面打印 (bool)
                - paper_size: 纸张大小 (str)
                - printer: 打印机名称 (str, optional)
        
        Returns:
            job_id: 打印任务ID
        """
        if not self.conn:
            raise Exception("CUPS服务未连接")
        
        if not os.path.exists(file_path):
            raise Exception("文件不存在")
        
        # 确定使用的打印机
        printer_name = settings.get('printer') or self.get_default_printer()
        if not printer_name:
            raise Exception("没有可用的打印机")
        
        # 构建打印选项
        options = {}
        
        # 份数
        copies = settings.get('copies', 1)
        if 1 <= copies <= 5:  # 限制最大份数
            options['copies'] = str(copies)
        
        # 双面打印
        if settings.get('duplex', False):
            options['sides'] = 'two-sided-long-edge'
        else:
            options['sides'] = 'one-sided'
        
        # 纸张大小
        paper_size = settings.get('paper_size', 'A4')
        paper_mapping = {
            'A4': 'A4',
            'A3': 'A3',
            'Letter': 'Letter'
        }
        if paper_size in paper_mapping:
            options['media'] = paper_mapping[paper_size]
        
        # 页面范围（仅对PDF文件）
        page_ranges = settings.get('page_ranges')
        if page_ranges:
            options['page-ranges'] = page_ranges
        
        # 其他常用选项
        options['fit-to-page'] = 'true'  # 适应页面
        options['print-quality'] = '4'   # 正常质量
        
        try:
            # 提交打印任务
            job_id = self.conn.printFile(
                printer_name,
                file_path,
                f"Web Print - {os.path.basename(file_path)}",
                options
            )
            
            print(f"打印任务已提交: Job ID {job_id}, 打印机: {printer_name}")
            return job_id
            
        except Exception as e:
            raise Exception(f"打印任务提交失败: {str(e)}")
    
    def get_job_status(self, job_id: int) -> Dict:
        """
        获取打印任务状态
        
        Args:
            job_id: 任务ID
            
        Returns:
            状态信息字典
        """
        if not self.conn:
            return {'state': 'error', 'message': 'CUPS服务未连接'}
        
        try:
            jobs = self.conn.getJobs()
            
            if job_id in jobs:
                job = jobs[job_id]
                job_attr : Dict = self.conn.getJobAttributes(job_id)
                state_mapping = {
                    3: 'pending',     # IPP_JOB_PENDING
                    4: 'held',        # IPP_JOB_HELD  
                    5: 'processing',  # IPP_JOB_PROCESSING
                    6: 'stopped',     # IPP_JOB_STOPPED
                    7: 'canceled',    # IPP_JOB_CANCELED
                    8: 'aborted',     # IPP_JOB_ABORTED
                    9: 'completed'    # IPP_JOB_COMPLETED
                }
                
                state = state_mapping.get(job_attr.get('job-state', 3), 'unknown')
                
                return {
                    'state': state,
                    'message': job_attr.get('job-state-message', ''),
                    'printer': job_attr.get('job-printer-uri', '').split('/')[-1],
                    'pages': job_attr.get('job-media-sheets-completed', 0)
                }
            else:
                # 任务不在队列中，可能已完成或失败
                return {
                    'state': 'completed',
                    'message': '任务已完成或不存在'
                }
                
        except Exception as e:
            return {
                'state': 'error',
                'message': f'获取状态失败: {str(e)}'
            }
    
    def cancel_job(self, job_id: int) -> bool:
        """取消打印任务"""
        if not self.conn:
            return False
        
        try:
            self.conn.cancelJob(job_id)
            return True
        except:
            return False
    
    def get_printer_status(self, printer_name: str) -> Dict:
        """获取打印机状态"""
        if not self.conn:
            return {'state': 'error', 'message': 'CUPS服务未连接'}
        
        try:
            attrs = self.conn.getPrinterAttributes(printer_name)
            
            state_mapping = {
                3: 'idle',
                4: 'processing', 
                5: 'stopped'
            }
            
            state = state_mapping.get(attrs.get('printer-state', 3), 'unknown')
            
            return {
                'state': state,
                'message': attrs.get('printer-state-message', ''),
                'accepting_jobs': attrs.get('printer-is-accepting-jobs', False)
            }
            
        except Exception as e:
            return {
                'state': 'error',
                'message': f'获取打印机状态失败: {str(e)}'
            }