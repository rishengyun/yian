import React from 'react';

interface TopToastProps {
  visible: boolean;
  message: string;
  onClose: () => void;
}

const toastStyle: React.CSSProperties = {
  position: 'fixed',
  top: 0,
  left: 0,
  width: '100%',
  background: 'linear-gradient(90deg, rgba(144,238,144,0.95) 0%, rgba(204,255,204,0.92) 100%)', // 渐变浅绿
  color: '#256075',
  textAlign: 'center',
  padding: '16px 0 20px 0',
  zIndex: 9999,
  fontSize: 17,
  fontWeight: 600,
  letterSpacing: 1,
  transition: 'transform 0.35s cubic-bezier(.4,2,.6,1), box-shadow 0.25s',
  transform: 'translateY(0) scale(1)',
  borderBottomLeftRadius: 22,
  borderBottomRightRadius: 22,
  boxShadow: '0 4px 24px 0 rgba(60,180,60,0.10)',
  backdropFilter: 'blur(3px)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
};

const hiddenStyle: React.CSSProperties = {
  ...toastStyle,
  transform: 'translateY(-100%) scale(0.98)',
  boxShadow: 'none',
};

const iconStyle: React.CSSProperties = {
  marginRight: 10,
  fontSize: 20,
  verticalAlign: 'middle',
};

const TopToast: React.FC<TopToastProps> = ({ visible, message, onClose }) => {
  React.useEffect(() => {
    if (visible) {
      // 获取验证码的message格式为"xxx：xxxxxx"，显示5秒，否则3秒
      const isCode = message.includes('：');
      const timer = setTimeout(onClose, isCode ? 5000 : 3000);
      return () => clearTimeout(timer);
    }
  }, [visible, onClose, message]);

  return (
    <div
      style={visible ? toastStyle : hiddenStyle}
      onClick={onClose}
      onMouseEnter={e => (e.currentTarget.style.transform = 'scale(1.025)')}
      onMouseLeave={e => (e.currentTarget.style.transform = 'scale(1)')}
    >
      <span style={iconStyle}>🔔</span>
      {message}
    </div>
  );
};

export default TopToast; 