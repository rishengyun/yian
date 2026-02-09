type Listener = (...args: any[]) => void;

class EventBus {
  private events: { [key: string]: Listener[] } = {};
  private lastArgs: { [key: string]: any[] } = {};

  on(event: string, listener: Listener) {
    if (!this.events[event]) this.events[event] = [];
    this.events[event].push(listener);
    // 事件回放
    if (this.lastArgs[event]) {
      listener(...this.lastArgs[event]);
      // 只回放一次
      delete this.lastArgs[event];
    }
  }

  off(event: string, listener: Listener) {
    if (!this.events[event]) return;
    this.events[event] = this.events[event].filter(l => l !== listener);
  }

  emit(event: string, ...args: any[]) {
    if (!this.events[event] || this.events[event].length === 0) {
      // 没有监听器，先缓存
      this.lastArgs[event] = args;
      return;
    }
    this.events[event].forEach(listener => listener(...args));
  }
}

const eventBus = new EventBus();
export default eventBus; 