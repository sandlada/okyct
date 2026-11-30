/**
 * [Hexagonal Layer: Domain Model]
 * sRGB / 线性 RGB 三通道颜色模型。
 * 通道范围均为 [0, 1]。编码 sRGB 与线性光共用此结构，含义由调用的转换函数决定。
 * 约束：零外部依赖
 */

export interface RGB {
  r: number
  g: number
  b: number
}
