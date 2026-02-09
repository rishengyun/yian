import React, { useState, useEffect } from 'react';
import eventBus from '../utils/EventBus';
import TopToast from './TopToast';

const GlobalModal = () => {
  const [visible, setVisible] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const handler = (title: string, message: string, _onConfirm: any, extra?: any) => {
      // 针对获取验证码接口特殊处理
      if (title === '提示' && extra && extra.apiPath === '/api/auth/send_sms_code' && extra.code) {
        setMessage(`${message}：${extra.code}`);
      } else {
        setMessage(message);
      }
      setVisible(true);
    };
    eventBus.on('showModal', handler);
    return () => {
      eventBus.off('showModal', handler);
    };
  }, []);

  return (
    <TopToast
      visible={visible}
      message={message}
      onClose={() => setVisible(false)}
    />
  );
};

export default GlobalModal; 