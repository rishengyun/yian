/**
 * 用户角色处理工具函数
 * 
 * 本工具用于统一处理用户角色相关的函数，确保全局使用一致的角色命名标准：
 * - 老人角色: 'elderly'
 * - 子女角色: 'child'
 */

/**
 * 标准化用户角色，确保使用统一的角色名称
 * @param role 待标准化的角色
 * @returns 标准化后的角色
 */
export function normalizeRole(role: string): 'elderly' | 'child' {
  if (role === 'elder') {
    return 'elderly';
  } else if (role === 'family') {
    return 'child';
  } else if (role === 'elderly' || role === 'child') {
    return role as 'elderly' | 'child';
  }
  
  // 默认返回老人角色
  console.warn(`未知角色类型: ${role}，默认返回elderly`);
  return 'elderly';
}

/**
 * 检查用户是否为老人角色
 * @param role 用户角色
 * @returns 是否为老人角色
 */
export function isElderly(role?: string): boolean {
  if (!role) return false;
  return normalizeRole(role) === 'elderly';
}

/**
 * 检查用户是否为子女角色
 * @param role 用户角色
 * @returns 是否为子女角色
 */
export function isChild(role?: string): boolean {
  if (!role) return false;
  return normalizeRole(role) === 'child';
}

/**
 * 获取用户角色的中文显示文本
 * @param role 用户角色
 * @returns 角色的中文显示文本
 */
export function getRoleDisplayText(role?: string): string {
  if (!role) return '';
  return isElderly(role) ? '老人' : '子女';
} 