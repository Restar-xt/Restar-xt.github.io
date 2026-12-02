// 预置专利与典型镜头示例（供一键载入测试与演示）
export const PATENT_EXAMPLES = [
  {
    id: "doublet",
    labelKey: "tools.exDoublet",
    text: `Patent Example: Achromatic Doublet (f = 100 mm, F/5)
面号    R          d        nd        νd      Glass
1      61.470     6.00    1.51680   64.17   N-BK7
2     -44.640     2.50    1.67271   32.25   N-SF5
3    -129.850    95.92
像面     ∞

f=100.0  Fno=5.0  BFL=95.92  ω=3.0°`,
  },
  {
    id: "cooke",
    labelKey: "tools.exCooke",
    text: `US Patent Example: Cooke Triplet (47.1 mm F/3.5)
Surf   R          d        nd        vd
1     22.013     3.26    1.62041   60.32
2   -435.760     6.01
3    -22.213     1.00    1.62004   36.37
STO   20.292     6.75
5     79.683     2.95    1.62041   60.32
6    -18.395    41.35
IMG     ∞

EFL=47.10  BFL=41.35  Fno=3.5  2ω=40.0°`,
  },
  {
    id: "aspheric",
    labelKey: "tools.exAspheric",
    text: `CN114000001A 实施例 1 手机广角非球面镜头
面号    R          d        nd        νd
STO    ∞         -0.25
1*     1.850      0.68    1.54400   55.90
2*     7.200      0.12
3*    -4.800      0.34    1.63550   23.90
4*     4.150      0.45
5*     3.250      0.52    1.54400   55.90
6*    -6.400      0.48
7      ∞          0.21    1.51680   64.17
8      ∞          0.65
像面    ∞

非球面系数
面号     S1           S2           S3           S4
K       -0.85         0.0         12.0         -5.2
A4       1.20E-02    -2.50E-02    3.10E-02    -1.80E-02
A6      -3.40E-03     4.10E-03   -8.20E-03     2.60E-03
A8       4.50E-04    -6.20E-04    1.10E-03    -3.10E-04

第5面  K=-1.50  A4=-1.10E-02  A6=2.30E-03  A8=-2.20E-04
第6面  K=-2.10  A4=8.50E-03   A6=-1.60E-03 A8=1.40E-04

f=5.12  Fno=1.80  ω=38.0°`,
  },
  {
    id: "mirror",
    labelKey: "tools.exCatadioptric",
    text: `Reflective Cassegrain Telescope Example
Surf   R          d        Material
STO   -400.0    -140.0     MIRROR
2     -160.0     240.0     MIRROR
IMG     ∞

EFL=800.0  BFL=240.0  Fno=8.0  ω=0.5°`,
  },
  {
    id: "zoom",
    labelKey: "tools.exZoom",
    text: `JP Patent Zoom Lens Example
Surf   R          d        nd        vd
1     42.50      3.80    1.51680   64.17
2    -85.20      d2
STO   -24.00     1.20    1.64769   33.85
4     26.50      d4
5     28.10      4.20    1.69680   55.53
6    -42.00      d6
IMG     ∞

Wide    Middle    Tele
d2     1.50     8.40     16.20
d4    14.50     8.10      2.30
d6    28.00    34.20     42.50

Fno=2.8  ω=28.0°`,
  },
];
