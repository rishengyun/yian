import React, { createContext, useContext, useState, ReactNode } from 'react';

interface ModalState {
  visible: boolean;
  title: string;
  message: string;
  onConfirm?: () => void;
}

interface ModalContextProps extends ModalState {
  showModal: (title: string, message: string, onConfirm?: () => void) => void;
  hideModal: () => void;
}

const ModalContext = createContext<ModalContextProps | undefined>(undefined);

export const useGlobalModal = () => {
  const context = useContext(ModalContext);
  if (!context) throw new Error('useGlobalModal must be used within GlobalModalProvider');
  return context;
};

export const GlobalModalProvider = ({ children }: { children: ReactNode }) => {
  const [state, setState] = useState<ModalState>({
    visible: false,
    title: '',
    message: '',
    onConfirm: undefined,
  });

  const showModal = (title: string, message: string, onConfirm?: () => void) => {
    setState({ visible: true, title, message, onConfirm });
    if (typeof window !== 'undefined') {
      (window as any).showGlobalModal = showModal;
    }
  };
  const hideModal = () => {
    setState((prev) => ({ ...prev, visible: false }));
  };

  return (
    <ModalContext.Provider value={{ ...state, showModal, hideModal }}>
      {children}
    </ModalContext.Provider>
  );
}; 