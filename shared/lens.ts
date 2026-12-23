// Lens: what real glass does to a picture. The table and the maths; no renderer.
// tools/lenstrace.mjs traces each lens from its patent and writes the table below.
// Film draws it: filmcam-gl.ts on raw WebGL2, filmcam-tsl.ts on WebGPURenderer.
// Both load only when a lens knob is on. The knobs are LensLook in lens-fx.ts.
//
// Lengths are shares of the frame's half diagonal: r is 0 in the middle and 1 in the corner.
import { LENS_LIGHTS, formulaGhosts, type LensLight, type LensLook } from './lens-fx.js';
import type { StarSpec } from './starburst.js';

/** One traced lens. */
export type Lens = {
  key: string; patent: string;
  /** The widest f-number, and the blades of the aperture. */
  fno: number; blades: number;
  /** The undistorted picture's radius over the film's, in powers of r squared. */
  dist: readonly number[];
  /** A cylinder's extra bend across the width, in powers of x squared. */
  wide?: readonly number[];
  /** The light toward the corner with no rim in the way, in powers of r squared. */
  own: readonly number[];
  /** The two rims' shadows on the aperture: how far each moves by the corner, and its radius. */
  rims: readonly number[];
  /** How much larger red and blue stand in the corner than green. */
  ca: readonly number[];
  /** The corner's blur at full aperture: round the middle, then toward it. */
  blur: readonly number[];
  /** Reflections: size of the second picture, its blur, its light, and its colour through a coat. */
  ghosts: readonly (readonly number[])[];
  /** Faces, transmission, coating angles, red and blue paths, rim and stop cuts. */
  pupils: readonly (readonly number[])[];
  /** How much a cylinder squeezes the width. */
  squeeze?: number;
};

/** The lenses, in the order of the lens knob from 1 up. */
export const LENSES: readonly Lens[] = [
  // <lenses> tools/lenstrace.mjs --write fills this table.
  { key: 'biotar', patent: 'US 1,786,916 (Merté, 1930), example 1', fno: 1.4, blades: 10, dist: [0.9373, 0.04658, 0.005454, 0.01066], own: [1.289, -1.033], rims: [0.8445, 1.042, 0.4751, 1], ca: [-0.00033, 0.0006034], blur: [0.002471, 0.01628], ghosts: [[0.5612, 1.212, 0.6986, 0.9258, 0.4819, 1], [-1.218, 1.693, 0.7492, 0.05476, 0.1401, 1], [-0.1305, 1.939, 0.5803, 1, 0.5605, 0.8097], [1.195, 2.195, 0.6986, 0.9258, 0.4819, 1], [3.187, 2.509, 0.5803, 1, 0.5605, 0.8097], [2.983, 4.889, 0.7042, 0.9715, 0.4928, 1], [-0.2462, 2.348, 0.5803, 0.4192, 0.3263, 1], [-1.354, 2.679, 0.6986, 0.4444, 0.408, 1], [0.5262, 1.899, 0.003294, 0.2643, 0.4124, 1], [-0.8323, 0.397, 0.3144, 0.02434, 0.05715, 1], [0.6286, 0.07482, 0.001482, 0.2447, 0.1987, 1], [0.7763, 0.371, 0.3144, 0.4371, 0.2153, 1], [-0.1559, 0.1225, 0.2611, 1, 0.2917, 0.8746], [-0.8771, 0.793, 0.3144, 0.1177, 0.1713, 1], [1.094, 0.2087, 0.3144, 1, 0.3545, 0.7764], [-0.2942, 0.6103, 0.2611, 0.3881, 0.1573, 1]], pupils: [[0, 1, 1, 0.8749, 0.9593, 0.00008264, 0.9998, -0.0006919, 1.001, 0.8786, -0.1206, 1.738, 0.422, 0, 0, 0, 0], [8, 11, 0.8851, 0.6902, 1, 0.0009966, 0.9996, -0.008963, 1.004, 1.068, -1.317, 1.138, 0.3979, 0, 0, 0, 0], [0, 4, 0.7876, 0.9918, 0.9162, -0.0001067, 1, 0.00092, 0.9998, 2.285, -0.09813, 0.7224, 0.02803, 0, 0, 0, 0], [1, 9, 0.6298, 0.9988, 0.919, -0.003851, 1.001, 0.03367, 0.9929, 0.8958, -0.6632, 2.739, 1.868, 0, 0, 1.316, 1.172], [4, 9, 0.7829, 0.9273, 0.919, -0.002905, 1.002, 0.0255, 0.9846, 0.8958, -0.6632, 2.496, 3.5, 0, 0, 0.737, 1.335], [1, 6, 0.8044, 0.918, 0.964, -0.002929, 1, 0.02554, 0.9964, 1.138, -0.3979, 6.789, 3.973, 0, 0, 3.765, 2.093], [1, 4, 0.8896, 0.9951, 0.9171, -0.0002137, 1, 0.00184, 0.9974, 2.592, -0.1852, 0.6347, 0.05289, 0, 0, 0, 0], [8, 9, 1, 0.9558, 0.919, 0.001404, 0.9997, -0.01251, 1.002, 0.8958, -0.6632, 1.138, 0.3979, 0, 0, 0, 0], [2, 3, 1, 0.8195, 0.863, -0.0003898, 1, 0.003475, 0.9979, 0.5989, -0.725, 2.255, 0.3957, 0, 0, 0, 0], [8, 9, 1, 0.9558, 0.919, 0.0009538, 0.9981, -0.008433, 1.016, 1.208, -0.4498, 1.138, 0.3979, 0, 0, 0, 0], [2, 3, 1, 0.8195, 0.863, -0.002359, 0.8857, 0.02074, 1.998, 0.5989, -0.725, 2.156, 0.349, 0, 0, 1.389, 0.3867], [0, 1, 1, 0.7869, 0.9542, -0.00133, 1.006, 0.01186, 0.9425, 0.799, -0.7403, 1.106, 0.5838, 0, 0, 0, 0], [0, 4, 0.7876, 0.9918, 0.9162, 0.0003427, 0.9251, -0.00296, 1.656, 2.182, -0.08654, 0.7224, 0.02803, 1.418, -0.09591, 0, 0], [8, 9, 1, 0.9558, 0.919, 0.0008499, 0.9998, -0.007557, 1.002, 1.218, -0.3049, 1.138, 0.3979, 0, 0, 0, 0], [0, 1, 1, 0.8749, 0.9593, -0.003274, 0.9512, 0.02866, 1.429, 0.8786, -0.1206, 1.7, 0.3722, 0, 0, 0.8839, 0.4125], [1, 4, 0.8896, 0.9951, 0.9171, 0.000632, 0.9838, -0.005457, 1.141, 2.453, -0.1633, 0.6347, 0.05289, 1.718, -0.181, 0, 0]] },
  { key: 'petzval', patent: 'US 2,500,046 (Schade, 1950)', fno: 2, blades: 14, dist: [1.002, -0.0005438, -0.001067, -0.0008275], own: [0.2392, -0.31], rims: [0.7465, 1.104, 0.3527, 1.003], ca: [-0.000533, 0.0009367], blur: [-0.01072, 0.01788], ghosts: [[1.155, 0.1609, 0.8018, 0.5182, 0.3783, 1], [1.985, 0.2028, 0.7425, 0.1382, 0.1441, 1], [1.485, 0.4231, 0.8018, 1, 0.3963, 0.8929], [2.591, 1.348, 0.8018, 0.2292, 0.1455, 1], [0.6439, 1.972, 0.7425, 0.6755, 0.4396, 1], [0.4193, 1.614, 0.4777, 0.3986, 0.4595, 1], [2.082, 0.9868, 0.8018, 0.106, 0.124, 1], [0.9593, 1.583, 0.6673, 0.1824, 0.2051, 1], [-0.451, 2.369, 0.7206, 0.1399, 0.1765, 1], [0.4023, 0.03379, 0.215, 0.0727, 0.09425, 1], [-1.196, 0.5998, 0.3341, 0.4563, 0.1932, 1], [0.1676, 0.2611, 0.003466, 0.2125, 0.2151, 1], [-0.659, 0.5625, 0.3003, 0.03326, 0.04207, 1], [0.3499, 0.7322, 0.3608, 0.03206, 0.02568, 1], [0.1125, 0.7345, 0.003466, 0.7871, 0.4609, 1], [-0.6747, 0.3915, 0.3341, 0.1232, 0.09016, 1]], pupils: [[5, 6, 1, 0.9799, 0.9061, -0.0001336, 1, 0.001182, 0.9963, 0.9998, -0.398, 0.8346, 0.7371, 0, 0, 0, 0], [2, 7, 0.6799, 0.9705, 0.9901, -0.001186, 1.005, 0.0104, 0.9564, 0.1525, -2.955, 0.9998, 0.398, 0.31, -1.897, 0, 0], [4, 6, 0.8836, 1, 0.9061, -0.003943, 0.9878, 0.03459, 1.106, 0.9998, -0.398, 0.8126, 0.8548, 0, 0, 0, 0], [4, 7, 0.7695, 0.9874, 0.9901, -0.003002, 0.9978, 0.02634, 1.019, 0.9998, -0.398, 0.9838, 1.264, 0, 0, 0, 0], [2, 6, 0.7807, 0.9982, 0.9061, -0.0035, 1.002, 0.03067, 0.9786, 0.902, -0.6267, 2.176, 1.139, 0, 0, 0.948, 0.8166], [0, 2, 0.9982, 0.9597, 0.9731, 0.0002882, 0.9994, -0.002497, 1.005, 0.4193, -0.4982, 1.97, 0.2922, 0, 0, 0, 0], [5, 7, 0.8709, 0.9958, 0.9901, 0.001679, 1.002, -0.01466, 0.9843, 0.9998, -0.398, 0.8972, 1.036, 0, 0, 0, 0], [2, 4, 1, 0.9938, 0.9621, -0.0001427, 1, 0.001256, 1, 0.9333, -0.5681, 1.613, 1.512, 0.1623, -0.7075, 0.6039, 0.9979], [4, 5, 1, 0.8984, 0.9002, 0.001863, 0.9989, -0.01635, 1.01, 0.9333, -0.5681, 0.9998, 0.398, 0, 0, 0, 0], [0, 2, 0.9982, 0.9597, 0.9731, 0.0002648, 1.03, -0.002297, 0.7383, 1.85, -0.2382, 0.4193, 0.4982, 1.305, -0.2967, 0, 0], [2, 6, 0.7807, 0.9982, 0.9061, -0.003279, 1.025, 0.03076, 0.7842, 2.091, -1.14, 0.902, 0.6267, 0.948, -0.8166, 0.7117, 0.2484], [0, 1, 1, 0.9926, 0.965, 0.00002429, 0.9972, -0.0002123, 1.025, 0.4576, -0.04122, 2.025, 0.09924, 0, 0, 1.522, 0.1236], [2, 4, 1, 0.9938, 0.9621, 0.00006901, 1, -0.0006151, 0.9982, 1.419, -0.1595, 1.463, 1.476, 0.1623, -0.7075, 1.218, 0.8407], [4, 7, 0.7695, 0.9874, 0.9901, -0.0003562, 1, 0.003111, 0.9968, 0.8615, -0.987, 0.9998, 0.398, 0, 0, 0, 0], [0, 1, 1, 0.9926, 0.965, -0.0005786, 1.016, 0.005054, 0.8581, 2.107, -0.1095, 0.4576, 0.04122, 1.225, -0.1157, 0, 0], [2, 6, 0.7807, 0.9982, 0.9061, 0.0006972, 0.9976, -0.006108, 1.021, 1.504, -0.288, 2.005, 1.128, 0, 0, 1.549, 0.5881]] },
  { key: 'triplet', patent: 'US 2,503,751 (Litten, Aklin and Altman, 1950), figure 2', fno: 1.9, blades: 6, dist: [0.9883, 0.01192, 0.0008791, -0.001071], own: [-0.1492, 0.06554], rims: [0, 2, 0.7406, 1.354], ca: [-0.001979, 0.00365], blur: [-0.0003565, -0.001376], ghosts: [[0.6815, 0.8591, 0.8802, 0.07974, 0.07649, 1], [-0.06671, 0.8543, 0.7981, 0.5277, 0.38, 1], [0.2848, 1.291, 1.085, 0.8093, 0.1853, 1], [1.932, 1.3, 0.9839, 0.04872, 0.06232, 1], [1.569, 1.333, 0.7981, 0.2808, 0.332, 1], [-0.5476, 2.496, 0.8802, 0.5456, 0.2054, 1], [-0.1361, 1.469, 0.8802, 1, 0.2116, 0.2144], [0.3802, 1.605, 0.7981, 0.04104, 0.1237, 1], [-1.202, 6.907, 0.7139, 0.4595, 0.4076, 1], [-0.4597, 0.3058, 0.3591, 0.02166, 0.04698, 1], [-0.2082, 0.6563, 0.3961, 0.02239, 0.0254, 1]], pupils: [[1, 2, 1, 0.9797, 0.8957, -0.0009045, 1.001, 0.008197, 0.9905, 0.5922, -0.68, 0.9842, 0.1527, 0, 0, 0, 0], [2, 6, 0.7699, 0.6286, 0.9913, -0.0003852, 1.001, 0.00314, 0.9892, 2.603, -1.234, 0.8689, 0.5252, 2.776, -1.387, 0, 0], [0, 1, 1, 0.9369, 0.9308, -0.00005501, 1, 0.0005358, 0.9989, 0.2474, -0.5729, 1.081, 0.0638, 0, 0, 0, 0], [1, 5, 0.7816, 0.9246, 0.9623, -0.004203, 0.9923, 0.03724, 1.067, 0.8689, -0.5252, 1.418, 1.498, 0, 0, 1.423, 1.346], [3, 5, 1, 0.9904, 0.9623, 0.000603, 1, -0.005008, 0.9958, 0.8689, -0.5252, 1.262, 0.8912, 0, 0, 1.216, 0.6817], [1, 3, 0.8841, 0.9867, 0.9043, -0.0007676, 1.001, 0.006538, 0.9889, 1.351, -0.1227, 0.4126, 0.1026, 0, 0, 0, 0], [0, 3, 0.7586, 0.9845, 0.9105, -0.0001264, 1, 0.001071, 0.998, 1.121, -0.03049, 0.6051, 0.0255, 0, 0, 0, 0], [2, 5, 0.8841, 0.9047, 0.9623, 0.00002076, 1.001, -0.0001621, 0.9899, 0.821, -0.3061, 0.8689, 0.5252, 0.9834, -0.1385, 0, 0], [2, 3, 1, 0.9986, 0.9115, -0.001526, 1.001, 0.01289, 0.9873, 2.339, -0.2693, 1.044, 0.02044, 0, 0, 0, 0], [2, 5, 0.8841, 0.9047, 0.9623, -0.0002079, 0.9952, 0.001445, 1.041, 0.821, -0.3061, 0.7222, 1.793, 0.9834, -0.1385, 0.8856, 1.939], [1, 3, 0.8841, 0.9867, 0.9043, -0.0004089, 1, 0.003532, 0.9963, 0.4126, -0.1026, 1.665, 0.2061, 0, 0, 1.752, 0.2784]] },
  { key: 'planar', patent: 'DE 1,170,157 (Carl Zeiss, 1964)', fno: 1.4, blades: 6, dist: [0.9802, 0.01952, 0.0005234, -0.0002158], own: [0.73, -0.7395], rims: [0.89, 1, 0.5218, 1], ca: [-0.0002843, 0.0005931], blur: [-0.00003065, 0.001515], ghosts: [[0.7461, 0.2049, 1.105, 0.5338, 0.1153, 1], [1.397, 0.747, 1.26, 0.01125, 0.02734, 1], [0.3968, 0.934, 1.26, 0.1524, 0.203, 1], [-0.2165, 1.067, 1.105, 1, 0.1184, 0.1383], [2.343, 1.17, 0.9699, 0.04658, 0.07705, 1], [-0.8139, 2.233, 1.105, 0.4017, 0.2572, 1], [0.5279, 1.013, 0.9699, 0.8386, 0.2566, 1], [-0.2192, 1.635, 1.105, 0.02965, 0.03464, 1], [-1.935, 5.883, 0.7857, 0.1166, 0.1172, 1], [-1.144, 0.5879, 0.0002478, 0.6285, 0.1794, 1], [0.8972, 0.06109, 0.5669, 0.1142, 0.02139, 1], [-0.05975, 0.1888, 0.2532, 0.03536, 0.06011, 1], [0.462, 0.4014, 0.4974, 0.285, 0.0133, 1], [0.06129, 0.9033, 0.5669, 0.3429, 0.2051, 1], [0.8475, 0.1125, 0.5669, 0.001714, 0.00555, 1], [1.064, 0.4541, 0.5669, 0.4001, 0.01215, 1]], pupils: [[10, 12, 0.8656, 0.7497, 0.9992, -0.000292, 1.001, 0.002682, 0.9887, 1.009, -1.065, 0.9709, 0.5502, 0, 0, 0, 0], [8, 10, 0.8476, 0.5718, 0.9916, -0.00227, 0.9961, 0.02018, 1.034, 0.9709, -0.5502, 1.397, 1.313, 0, 0, 0, 0], [8, 9, 1, 0.8175, 0.9546, 0.0001871, 0.9998, -0.001608, 1.002, 0.9729, -0.6261, 0.9709, 0.5502, 0, 0, 0, 0], [9, 12, 0.7336, 0.8231, 0.9992, 0.003932, 0.9963, -0.03462, 1.032, 1.085, -1.13, 0.9709, 0.5502, 0, 0, 0, 0], [1, 11, 0.4119, 0.9874, 0.9416, -0.007105, 1.003, 0.0623, 0.9718, 0.9709, -0.7226, 1.667, 4.168, 0.3156, -0.9792, 0.7205, 2.298], [9, 11, 0.8476, 0.9796, 0.9416, 0.003439, 0.9982, -0.03044, 1.015, 0.9709, -0.7226, 0.9709, 0.5502, 0, 0, 0, 0], [0, 1, 1, 0.8295, 0.9568, 0.0002173, 0.9995, -0.00183, 1.004, 0.5126, -0.5141, 1.808, 0.4364, 0, 0, 0, 0], [10, 11, 1, 0.9403, 0.9416, 0.0006386, 0.9995, -0.00568, 1.004, 0.9709, -0.7226, 0.9709, 0.5502, 0, 0, 0, 0], [1, 2, 1, 0.7295, 0.8526, -0.002737, 1.001, 0.0235, 0.9909, 5.834, -1.6, 0, 0, 0, 0, 0, 0], [6, 7, 1, 0.7645, 0.8738, 0.0004109, 0.991, -0.003532, 1.079, 0.9709, -0.5502, 1.01, 0.4934, 0, 0, 0, 0], [8, 9, 1, 0.8175, 0.9546, -0.00004579, 1.009, 0.0005075, 0.9265, 1.009, -1.068, 0.9709, 0.5502, 0, 0, 0, 0], [2, 4, 0.9995, 0.968, 0.9023, -0.0001243, 0.997, 0.001072, 1.027, 0.4091, -0.04504, 2.149, 0.09428, 0, 0, 0, 0], [10, 12, 0.8656, 0.7497, 0.9992, -0.000624, 1.002, 0.005551, 0.9861, 1.049, -1.211, 0.9709, 0.5502, 0, 0, 0, 0], [8, 9, 1, 0.8175, 0.9546, 0.003694, 0.9982, -0.03242, 1.016, 0.9729, -0.6261, 0.9709, 0.5502, 0, 0, 0, 0], [8, 9, 1, 0.8175, 0.9546, -0.002006, 1.025, 0.01777, 0.7821, 1.004, -1.069, 0.9709, 0.5502, 0, 0, 0, 0], [9, 10, 1, 0.6257, 0.9916, -0.0003875, 0.9987, 0.003577, 1.011, 0.9709, -0.5502, 1.621, 1.661, 0, 0, 0, 0]] },
  { key: 'anamorphic', patent: 'US 6,512,636 (2003), example 2: its front part, on the Planar', fno: 2, blades: 8, dist: [0.9941, 0.00581, 0.00004583, -0.000005442], own: [0.362, -0.3054], rims: [0.6692, 1, 0.4096, 1], ca: [-0.000302, 0.0006328], blur: [-0.00141, 0.001158], ghosts: [[0.7461, 0.2647, 1.105, 0.5338, 0.1153, 1], [-0.1469, 0.5174, 0.7855, 0.5619, 0.2664, 1], [1.36, 0.7279, 0.8979, 0.9998, 0.3853, 1], [0.3968, 1.207, 1.26, 0.1524, 0.203, 1], [2.343, 1.512, 0.9699, 0.04658, 0.07705, 1], [1.519, 1.788, 0.9321, 1, 0.3301, 0.8754], [-0.04291, 0.4416, 0.5625, 1, 0.6022, 0.8944], [1.397, 0.9653, 1.26, 0.01125, 0.02734, 1], [-0.2165, 1.38, 1.105, 1, 0.1184, 0.1383], [-1.019, 0.04734, 0.2872, 0.05016, 0.08954, 1], [-1.144, 0.7597, 0.0002478, 0.6285, 0.1794, 1], [-0.03087, 0.04152, 0.2531, 1, 0.1759, 0.2831], [-0.2905, 0.1264, 0.2539, 0.8402, 0.2968, 1], [-0.548, 0.04543, 0.2872, 0.6782, 0.4444, 1], [0.8972, 0.07895, 0.5669, 0.1142, 0.02139, 1], [-0.6385, 0.7794, 0.3545, 0.07586, 0.1152, 1]], pupils: [[16, 18, 0.8656, 0.9022, 0.9998, -0.000292, 1.001, 0.002682, 0.9887, 1.009, -0.8244, 0.9709, 1.262, 0, 0, 0, 0], [0, 7, 0.6106, 0.9998, 0.9912, -0.0002506, 0.9998, 0.002137, 1.001, 1.302, -0.09395, 0.8511, 0.034, 0, 0, 0, 0], [2, 15, 0.3404, 0.9823, 0.986, -0.00136, 0.9955, 0.01032, 1.037, 0.9709, -1.262, 3.504, 5.216, 0, 0, 3.13, 4.476], [14, 15, 1, 0.9343, 0.986, 0.0001871, 0.9998, -0.001608, 1.002, 0.9729, -0.4845, 0.9709, 1.262, 0, 0, 0, 0], [7, 17, 0.4119, 0.9963, 0.9818, -0.007105, 1.003, 0.0623, 0.9718, 0.9709, -0.5592, 1.667, 3.225, 0.3156, -0.7578, 0.7205, 1.778], [2, 12, 0.477, 0.9781, 0.9917, 0.001165, 1.003, -0.01148, 0.9762, 0.9709, -1.262, 6.838, 5.266, 0, 0, 5.865, 4.424], [0, 10, 0.4703, 1, 0.9743, -0.00001412, 0.9997, 0.0001168, 1.002, 1.253, -0.02745, 0.8687, 0.009933, 0, 0, 0, 0], [14, 16, 0.8476, 0.7896, 0.9975, -0.00227, 0.9961, 0.02018, 1.034, 0.9709, -1.262, 1.397, 1.016, 0, 0, 0, 0], [15, 18, 0.7336, 0.9367, 0.9998, 0.003932, 0.9963, -0.03462, 1.032, 1.085, -0.8741, 0.9709, 1.262, 0, 0, 0, 0], [3, 8, 0.6671, 0.9436, 0.996, -0.001329, 1.072, 0.01127, 0.3887, 0.9891, -1.126, 0.9406, 0.6517, 0, 0, 0, 0], [12, 13, 1, 0.9096, 0.9574, 0.0004109, 0.991, -0.003532, 1.079, 0.9709, -1.262, 1.01, 0.3818, 0, 0, 0, 0], [0, 10, 0.4703, 1, 0.9743, -0.0001264, 1.111, 0.0011, 0.01646, 1.403, -0.0394, 0.8687, 0.009933, 0, 0, 0, 0], [3, 10, 0.5937, 0.9998, 0.9757, -0.000188, 0.99, 0.001595, 1.085, 1.052, -0.1859, 0.2821, 0.951, 0, 0, 0, 0], [3, 8, 0.6671, 0.9897, 0.9893, 0.001525, 1.066, -0.01372, 0.398, 0.9999, -0.3506, 0.9345, 0.4393, 0, 0, 0, 0], [14, 15, 1, 0.9343, 0.986, -0.00004579, 1.009, 0.0005075, 0.9265, 1.009, -0.8267, 0.9709, 1.262, 0, 0, 0, 0], [2, 6, 0.7925, 0.9996, 0.9759, 0.002006, 0.9828, -0.01766, 1.151, 1.191, -0.7311, 0.8319, 0.04548, 0.7133, -0.3323, 0, 0]], squeeze: 1.942, wide: [0.0773, 0.02032] },
  { key: 'fisheye', patent: 'US 4,256,373 (Horimoto, 1981), embodiment 1', fno: 2.8, blades: 6, dist: [0.5498, 0.2465, -0.04895, 0.2513], own: [-0.08321, -0.01359], rims: [0, 2, 0, 2], ca: [-0.001022, 0.001961], blur: [0.00629, 0.004813], ghosts: [[1.609, 0.0898, 1.025, 0.03326, 0.0675, 1], [0.3024, 0.1245, 0.9627, 0.8211, 0.249, 1], [-0.1296, 0.1599, 1.016, 0.1965, 0.2524, 1], [0.1046, 0.1412, 0.9627, 0.2767, 0.2753, 1], [0.475, 0.1186, 0.7743, 0.1218, 0.1237, 1], [1.271, 0.1762, 0.774, 0.1292, 0.2701, 1], [-0.471, 0.3028, 0.9541, 0.8328, 0.2667, 1], [0.6408, 0.2295, 0.7813, 0.5624, 0.2596, 1], [1.217, 0.03691, 0.5902, 0.4665, 0.4623, 1], [0.1696, 0.8242, 0.4332, 0.05208, 0.04953, 1], [-1.182, 0.8234, 0.2409, 0.001001, 0.01619, 1], [-1.203, 0.1326, 0.2409, 0.03911, 0.1126, 1], [1.107, 0.8195, 0.3302, 0.01931, 0.06751, 1], [-0.2323, 0.6896, 0.457, 0.05208, 0.04953, 1], [0.569, 0.6421, 0.3485, 0.7304, 0.3392, 1], [0.2769, 0.02104, 0.4332, 0.01496, 0.01635, 1]], pupils: [[4, 8, 0.7737, 0.5742, 1, -0.004116, 0.9751, 0.03727, 1.228, 0, 0, 0, 0, 0, 0, 0, 0], [0, 4, 0.6881, 0.916, 0.7579, 0.001333, 0.9999, -0.01114, 0.9994, 0, 0, 0, 0, 0, 0, 0, 0], [0, 8, 0.4607, 0.9828, 0.8449, -0.0006142, 1.001, 0.005135, 0.9909, 0, 0, 0, 0, 0, 0, 0, 0], [0, 5, 0.5955, 0.9887, 0.9464, -0.00006092, 1.001, 0.0005781, 0.9921, 0, 0, 0, 0, 0, 0, 0, 0], [1, 2, 1, 0.6865, 0.9951, 0.00008129, 1.002, -0.0005637, 0.9835, 0, 0, 0, 0, 0, 0, 0, 0], [6, 8, 0.996, 0.8248, 0.9743, -0.001388, 0.9935, 0.01261, 1.059, 0, 0, 0, 0, 0, 0, 0, 0], [0, 1, 1, 0.8262, 0.5921, 0.0002748, 1, -0.002526, 0.9994, 0, 0, 0, 0, 0, 0, 0, 0], [3, 4, 1, 0.7789, 0.991, 0.0001173, 1, -0.0008235, 0.998, 0, 0, 0, 0, 0, 0, 0, 0], [2, 6, 0.6674, 0.6261, 0.984, -0.007163, 1.065, 0.06697, 0.3889, 0, 0, 0, 0, 0, 0, 0, 0], [0, 4, 0.6881, 0.916, 0.7579, 0.0007528, 0.9979, -0.006312, 1.019, 0, 0, 0, 0, 0.6021, -0.2473, 0, 0], [5, 14, 0.5489, 0.9874, 0.9516, 0.0009857, 1, -0.008997, 0.997, 0, 0, 0, 0, 0.5003, -0.8179, 0.5678, 0.3996], [5, 14, 0.5489, 0.9874, 0.9516, 0.00002586, 0.9865, -0.0006166, 1.12, 0, 0, 0, 0, 0.2312, -1.025, 0.5003, 0.8179], [5, 6, 1, 0.9203, 0.9597, -0.000974, 0.9986, 0.008781, 1.013, 0, 0, 0, 0, 0.5161, -0.9437, 0, 0], [0, 8, 0.4607, 0.9828, 0.8449, -0.0008215, 0.9948, 0.006901, 1.046, 0, 0, 0, 0, 0.288, -0.285, 0.6311, 0.106], [0, 2, 0.8666, 0.8461, 0.9879, 0.0003337, 0.9964, -0.002756, 1.033, 0, 0, 0, 0, 0.5938, -0.3559, 0, 0], [1, 4, 0.7939, 0.8001, 0.7817, 0.0006142, 0.9903, -0.005147, 1.076, 0, 0, 0, 0, 0, 0, 1.232, 0.2359]] },
  // </lenses>
];

/** Ghosts drawn, and points on the aperture for a ghost and for the corner's blur. */
export const LENS_GHOSTS = 6, LENS_TAPS = 20, LENS_BLUR = 12;
/** The most ghosts one named light draws. The first LENS_GHOSTS are the strongest. */
export const LIGHT_GHOSTS = 16;
/** A light at full white counts as this much light: the screen clips the rest. */
export const LENS_HOT = 6;
/** The light in the ghost of a named light at strength 1. */
export const KEY_GHOST = 0.6;
// The share of a ghost's light that bare, coated and multicoated glass sends back, eased for a screen.
const COAT = [2.5, 1, 0.3] as const;

/** A straight ray of light through a source: a spike or a streak. */
export type LensRay = {
  /** Its angle, its light at the source, its reach each way and its width, in frame heights. */
  a: number; k: number; reach: number; w: number;
  /** The distance between diffraction orders, in frame heights; 0 draws a smooth ray. */
  gap: number;
  /** Dispersion, then the two numbers of its falloff, then its anamorphic blue. */
  ca: number; fall: readonly [number, number]; blue: number;
  /** A faint wide skirt beside the line. */
  skirt: number;
};
/** A simulated starburst at a named light: its picture, strength, reach and blur in frame heights, and turn. */
export type LensStar = { spec: StarSpec; k: number; reach: number; blur: number; turn: number };
/** What one flare look draws. Highlights draw it from the picture, a named light from its place. */
export type FlareShot = {
  /** True when only the named lights flare. */
  named: boolean;
  /** m, b, and the light as RGB. Highlights draw LENS_GHOSTS, a named light every one. */
  ghosts: readonly { m: number; b: number; rgb: readonly [number, number, number]; field: number[][]; band: number[]; cuts: number[] }[];
  /** Any ghost to draw; how far red and blue part along a ghost's line. */
  ghostOn: boolean; ghostCa: number; ghostOval: number;
  rays: readonly LensRay[];
  /** The starbursts of a named light. Highlights draw spikes as rays. */
  stars: readonly LensStar[];
  /** The traced veil and ring, or the complete formula flare. */
  flare: LensFlare | null;
};
/** The numbers both shaders take. */
export type LensShot = FlareShot & {
  /** Anything to draw at all. */
  on: boolean;
  dist: readonly number[]; distK: number; bend: number; fit: number; wide: readonly number[];
  ca: readonly [number, number];
  /** The corner's darkness: 1 + x r² + y r⁴. */
  vig: readonly [number, number];
  rims: readonly number[]; blur: readonly [number, number]; oval: number;
  haze: number; mist: number;
  /** The dirt: its light, then its scale, reach, blur and contrast. */
  smudge: number; dirt: readonly [number, number, number, number];
  /** A ghost of a named light: the angle of one blade, and how round its edge is. */
  iris: readonly [number, number];
  /** Points on the aperture: LENS_TAPS for a ghost, LENS_BLUR for the corner. */
  taps: Float32Array; few: Float32Array;
};

/** Scale Lens amounts to flFlare and flBuoy gains, in veil, streak, ghost order. */
export const FORMULA_GAIN = { 2: [0.75, 0.7, 4], 3: [0.4, 0.7, 0.15] } as const;
/** Traced lights bypass flLens(). Model 0 is Spherical, 1 is Anamorphic. */
export type LensFlare = {
  traced: boolean;
  cinema: [number, number, number];
  model: 0 | 1; k: [number, number, number]; ring: number; size: number; ghostSize: number; tint: number;
  /** Blades, dispersion, coat from -1 to 1. Then thinness, length, core falloff, spacing. Then warmth and the rear ghost. */
  optics: [number, number, number]; look: [number, number, number, number]; style: [number, number];
};
/** The share of light at a wavelength that glass of index 1.6 sends back through a film of index 1.38. */
export const coatBack = (nm: number, wave: number) => {
  const a = (1 - 1.38) / (1 + 1.38), b = (1.38 - 1.6) / (1.38 + 1.6), c = 2 * a * b * Math.cos(4 * Math.PI * 1.38 * nm / wave);
  return (a * a + b * b + c) / (1 + a * a * b * b + c);
};
const BANDS = [[590, 670], [510, 580], [430, 490]] as const;
/** The colour of a ghost that leaves two coated surfaces, brightest channel 1: thin-film interference. */
export function coatColour(nm1: number, nm2: number): [number, number, number] {
  const c = BANDS.map(([lo, hi]) => { let s = 0; for (let i = 0; i < 5; i++) { const w = lo + (hi - lo) * i / 4; s += coatBack(nm1, w) * coatBack(nm2, w); } return s; });
  const top = Math.max(...c);
  return [c[0] / top, c[1] / top, c[2] / top];
}
// A fixed draw from -1 to 1 for each surface.
const toss = (i: number) => { const x = Math.sin(i * 127.1 + 31.7) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };

/** How much further red and blue diffract than green at dispersion 1. */
export const RAY_SPREAD = [0.3, 0, -0.26] as const;
/** How far one order smears over the band of a channel, and the width of the source's own order. */
export const RAY_ORDER = [0.07, 0.05] as const;
/** The light of a ray at t frame heights from its source, before its blue. Both shaders hold a twin. */
export function rayLight(r: LensRay, t: number): [number, number, number] {
  return RAY_SPREAD.map(d => {
    const s = 1 + d * r.ca, x = t / (r.reach * s), e = r.k * Math.exp(-r.fall[0] * x) / (1 + r.fall[1] * x) / s;
    if (!(r.gap > 0)) return e;
    const n = t / (r.gap * s), sharp = 1 / (39.478 * ((RAY_ORDER[0] * n) ** 2 + RAY_ORDER[1] ** 2));
    return e * Math.exp(sharp * (Math.cos(2 * Math.PI * n) - 1));
  }) as [number, number, number];
}
const BLADE = [3, 10] as const, MESH = [1.9, 2] as const, STREAK = [2.5, 3] as const;
/** The spikes of one source. Parallel edges share a line, so an odd blade count gives twice the spikes. */
export function lensSpikes(v: LensLook, blades: number, star: number, tall: number): LensRay[] {
  if (!(star > 0)) return [];
  // An anamorphic lens squeezes the picture, and the projector widens the flare with it.
  const wide = squeezeOf(v);
  return spikeRays(v, blades, star, tall).map(r => {
    const x = Math.cos(r.a) * wide, y = Math.sin(r.a), k = Math.hypot(x, y);
    return wide === 1 ? r : { ...r, a: Math.atan2(y, x), reach: r.reach * k, gap: r.gap * k };
  });
}
/** How much wider than tall the lens draws its flare: 1 for a spherical lens. */
export const squeezeOf = (v: LensLook): number => (v.lens > 0 ? LENSES[Math.round(v.lens) - 1]?.squeeze ?? 1 : 1);
function spikeRays(v: LensLook, blades: number, star: number, tall: number): LensRay[] {
  const turn = v.spikeTurn * Math.PI / 180, up = Math.PI / 2;
  // reach runs in half diagonals; tall turns it into frame heights.
  const fan = (n: number, a0: number, k: number, reach: number, o: Partial<LensRay> = {}): LensRay[] =>
    Array.from({ length: n }, (_, i) => ({ a: a0 + turn + i * Math.PI / n, k: k * star, reach: reach * v.spikeLen * tall, w: 0.0016 * v.spikeW, gap: 0, ca: v.spikeCa, fall: BLADE, blue: 0, skirt: 0, ...o }));
  switch (v.flare === 4 ? 6 : Math.round(v.spikes)) {
    // A cross-screen filter's grooves: 4, 6 or 8 points.
    case 1: return fan(2, Math.PI / 4, 0.9, 0.42);
    case 2: return fan(3, up, 0.8, 0.42);
    case 3: return fan(4, up, 0.7, 0.42);
    // Four vanes hold a reflector's second mirror.
    case 4: return fan(2, up, 1, 0.55);
    // Hexagonal mirror segments, and the strut that adds the short pair.
    case 5: return [...fan(3, up, 1, 0.5), ...fan(1, 0, 0.45, 0.24)];
    // Two sheer cloths, a cross for each: Moire veils' distances.
    case 6: {
      const mesh = { w: 0.0022 * v.spikeW, fall: MESH };
      return [
        ...fan(2, 0, 0.6, 0.49, { ...mesh, gap: 0.14 * v.spikeGap }),
        ...v.twistK > 0 ? fan(2, -v.spikeTwist * Math.PI / 180, 0.6 * v.twistK, 0.49, { ...mesh, reach: 0.49 * v.twistLen * tall, gap: 0.14 * v.twistGap, ca: v.twistCa }) : [],
      ];
    }
    default: return fan(blades % 2 ? blades : blades / 2, up + 0.2, 1, 0.22 + 0.04 * v.stop);
  }
}

/** The light of a starburst at strength 1. */
const STAR_LIT = 0.024;
/** The smallest and largest size of a starburst, as a share of its reach at strength 1. */
const STAR_GROW = [0.08, 1.6] as const;
/** The size of a starburst for a light of strength k: its area follows the light. */
export const starGrow = (k: number): number => Math.min(STAR_GROW[1], Math.max(STAR_GROW[0], Math.sqrt(k)));
/** The simulated starbursts of a named light: one, or two where the mesh has a second layer. */
export function lensStars(v: LensLook, blades: number, tall: number): LensStar[] {
  if (!(v.star > 0)) return [];
  const source = v.flare === 4 ? 6 : Math.round(v.spikes), turn = v.spikeTurn * Math.PI / 180, blur = 0.0009 * v.spikeW;
  // A smaller aperture spreads its pattern wider, and its edges straighten.
  const spec = { source, blades, round: 0.06 - 0.008 * v.stop, ca: v.spikeCa, gap: 0.23 * v.spikeGap };
  const one = { spec, k: v.star * STAR_LIT, reach: 0.6 * tall * v.spikeLen * (source ? 1 : 2 ** (v.stop / 8)), blur, turn };
  if (source !== 6 || !(v.twistK > 0)) return [one];
  return [one, { spec: { ...spec, ca: v.twistCa, gap: 0.23 * v.twistGap }, k: one.k * v.twistK, reach: 0.6 * tall * v.twistLen, blur, turn: turn - v.spikeTwist * Math.PI / 180 }];
}

/** Points spread evenly over an aperture of n blades; round 1 is a circle. */
export function lensTaps(count: number, n: number, round: number): Float32Array {
  const out = new Float32Array(count * 2), step = 2 * Math.PI / Math.max(3, n);
  for (let i = 0; i < count; i++) {
    const a = i * 2.399963, t = ((a % step) + step) % step, flat = Math.cos(step / 2) / Math.cos(t - step / 2);
    const r = Math.sqrt((i + 0.5) / count) * (flat + (1 - flat) * round);
    out[i * 2] = Math.cos(a) * r; out[i * 2 + 1] = Math.sin(a) * r;
  }
  return out;
}

/** The share of the aperture two rims leave open at radius r; s is the aperture's own radius. */
export function lensOpen(rims: readonly number[], r: number, s: number): number {
  let n = 0, all = 0;
  for (let i = 0; i < 24; i++) for (let j = 0; j < 24; j++) {
    const x = (i + 0.5) / 12 - 1, y = (j + 0.5) / 12 - 1;
    if (x * x + y * y > 1) continue;
    all++;
    if (Math.hypot(x * s, y * s + rims[0] * r) <= rims[1] && Math.hypot(x * s, y * s - rims[2] * r) <= rims[3]) n++;
  }
  return n / all;
}

/** Where the picture's point sits that the film shows at (x, y); both run from the middle. */
export function lensWarp(s: Pick<LensShot, 'dist' | 'distK' | 'bend' | 'fit' | 'wide'>, x: number, y: number): [number, number] {
  const q = Math.min(1.2, x * x + y * y), d = s.dist;
  const g = Math.max(0.05, d[0] + q * (d[1] + q * (d[2] + q * d[3]))) ** s.distK * (1 + s.bend * q) / (1 + s.bend) * s.fit;
  return [x * g * (1 + x * x * (s.wide[0] + x * x * s.wide[1])), y * g];
}

const STRAIGHT = [1, 0, 0, 0], CLEAR = [0, 2, 0, 2];

/** Turns the knobs into what the shaders take. asp is the frame's width over its height. */
export function lensShot(v: LensLook, asp: number): LensShot {
  const lens = v.lens > 0 ? LENSES[Math.round(v.lens) - 1] : undefined, K = lens ? v.lensK : 0;
  const s = 2 ** (-v.stop / 2), blades = Math.round(v.blades) >= 3 ? Math.round(v.blades) : lens?.blades ?? 6;
  const coat = COAT[Math.round(v.coat)] ?? 1;

  // The frame's own edge must not show: the warped corners and sides stay inside it.
  const w = { dist: lens?.dist ?? STRAIGHT, distK: K, bend: v.bend * (v.bend > 0 ? 0.9 : 0.3), fit: 1, wide: (lens?.wide ?? [0, 0]).map(x => x * K) };
  const hx = asp / Math.hypot(asp, 1), hy = 1 / Math.hypot(asp, 1);
  let far = 0;
  for (let i = 0; i <= 12; i++) for (const [x, y] of [[hx, hy * i / 12], [hx * i / 12, hy]]) {
    const [a, b] = lensWarp(w, x, y);
    far = Math.max(far, a / hx, b / hy);
  }
  w.fit = 1 / far;

  // The light at two radii gives the curve: the rims, the glass, then the knob.
  const rims = lens?.rims ?? CLEAR, lit = (q: number) => {
    const r = Math.sqrt(q), own = lens ? Math.max(0.02, (1 + lens.own[0] * q + lens.own[1] * q * q) * lensOpen(rims, r, s) / Math.max(0.02, lensOpen(rims, 0, s))) : 1;
    return Math.min(1, own) ** K * Math.exp(-2.2 * v.vig * q);
  };
  const Q = 0.4225, a = lit(Q) - 1, b = lit(1) - 1, v4 = (a - b * Q) / (Q * Q - Q);

  const blur: [number, number] = [(lens?.blur[0] ?? 0) * K * s + 0.04 * v.swirl, (lens?.blur[1] ?? 0) * K * s + 0.006 * v.swirl];
  const flare = flareShot(v, asp), haze = flare.named ? 0 : v.veil * 0.6 * coat ** 0.7, round = v.stop < 0.5 ? 1 : 0.15;
  return {
    ...flare, ...w,
    on: !!lens && K > 0 || flare.ghostOn || flare.rays.length + flare.stars.length > 0 || haze > 0 || v.mist > 0 || v.smudge > 0 || !!flare.flare || v.bend !== 0 || v.vig > 0 || v.swirl > 0,
    ca: [(lens?.ca[0] ?? 0) * K, (lens?.ca[1] ?? 0) * K], vig: [b - v4, v4],
    rims: [rims[0] / s, rims[1] / s, rims[2] / s, rims[3] / s], blur, oval: lens?.squeeze ? 1 / lens.squeeze : 1,
    haze, mist: v.mist, smudge: v.smudge, dirt: [v.dirtScale, v.dirtArea, v.dirtSoft, v.dirtCut],
    iris: [2 * Math.PI / Math.max(3, blades), round],
    taps: lensTaps(LENS_TAPS, blades, round), few: lensTaps(LENS_BLUR, blades, round),
  };
}

/**
 * Turns the flare's knobs into ghosts, rays and the formula's numbers.
 * Each part has one amount, and 0 turns that part off: a lens shapes a part, and never adds one.
 */
export function flareShot(v: LensLook, asp: number): FlareShot {
  const lens = v.lens > 0 ? LENSES[Math.round(v.lens) - 1] : undefined, tall = Math.hypot(asp, 1) / 2;
  const s = 2 ** (-v.stop / 2), blades = Math.round(v.blades) >= 3 ? Math.round(v.blades) : lens?.blades ?? 6, coat = COAT[Math.round(v.coat)] ?? 1;
  // Ghosts shrink as the aperture closes, and the brightest one sets the scale.
  const formula = v.flare === 2 || v.flare === 3, named = v.flare > 0;
  const designed = formulaGhosts(v), ghostK = designed ? 0 : v.ghost * 0.3 * coat ** 0.7, src = lens ?? LENSES[3];
  const seen = src.ghosts.slice(0, named ? LIGHT_GHOSTS : LENS_GHOSTS).map(([m, b0, k, ...c]) => {
    // Compress defocus without flattening distinct reflections into one disc.
    const r = b0 * s, b = named ? 0.004 + r / (7 + 3.5 * r) : Math.min(0.32, Math.max(0.02, r));
    return { m, b, k: k / (r * r + 0.01), c };
  });
  const top = Math.max(...seen.slice(0, LENS_GHOSTS).map(g => g.k));
  const white = v.coat < 0.5 ? 0.75 : 0;
  const film = v.coat > 0 && v.coatNm > 0, nm = (i: number) => Math.max(0, v.coatNm + v.coatVar * toss(i));
  const ghosts = seen.map((g, i) => {
    const [first, last, through, cosA, cosB, red, redSize, blue, blueSize, ax, bx, ay, by, cx, dx, cy, dy] = src.pupils[i];
    const m = 1 + (g.m - 1) * v.ghostGap, k = Math.min(1, g.k / top) ** (named ? 0.5 : 0.7) * Math.min(1, 0.1 / g.b) ** 0.7 * ghostK * (g.m > 1 ? v.ghostBack : 1);
    // A ghost at the frame's centre would divide by nothing.
    const at = Math.abs(m) < 0.02 ? 0.02 : m;
    // The stop shrinks the incident beam. Its own shadow shrinks too.
    const cuts = [ax * s, bx, ay * s, by, cx, dx / s, cy, dy / s];
    const band = [red * v.ghostGap, blue * v.ghostGap, redSize - 1, blueSize - 1];
    const flux = k * through ** (v.coat === 0 ? 1 : v.coat === 1 ? 0.4 : 0.1);
    // Phase thickness falls with the cosine inside each film.
    const phase = (face: number, cos: number, r2: number) => nm(face) / Math.sqrt(1 + r2 * (1 / (cos * cos) - 1));
    const colour = (r2: number) => {
      const own = film ? coatColour(phase(first, cosA, r2), phase(last, cosB, r2)) : g.c;
      const mean = (own[0] + own[1] + own[2]) / 3, sat = film ? v.coatSat : 1;
      return own.map(x => (x + (mean - x) * (1 - sat) + (1 - x) * white) * flux) as [number, number, number];
    };
    // Sample once per setting, not per light or frame.
    const rgb = colour(0), field = named && film && flux > 0 ? [rgb, colour(0.25), colour(0.5), colour(0.75), colour(1)] : [];
    return { m: at, b: g.b * v.ghostSize, cuts, band, rgb, field };
  });
  const rays = named ? [] : lensSpikes(v, blades, v.star, tall), stars = named ? lensStars(v, blades, tall) : [], streak = formula ? 0 : v.streak;
  if (streak > 0) rays.push({ a: 0, k: 1.3 * streak, reach: 1.3 * v.streakLen * tall, w: 0.0016 * v.streakW, gap: 0, ca: 0, fall: STREAK, blue: v.streakTint, skirt: 0.12 });
  // An amount of 1 looks as strong in each type.
  const even = FORMULA_GAIN[v.flare === 3 ? 3 : 2];
  const flare: LensFlare | null = named && (v.veil > 0 || v.ring > 0 || v.wash > 0 || formula && v.streak > 0 || designed && v.ghost > 0) ? {
    traced: !formula,
    cinema: [v.streakEcho, v.ghostOval, v.wash],
    model: v.flare === 3 ? 1 : 0, k: formula ? [v.veil * even[0], v.streak * even[1], designed ? v.ghost * even[2] : 0] : [v.veil * coat ** 0.7, 0, 0], ring: v.ring, size: v.size, ghostSize: v.ghostSize, tint: v.streakTint,
    optics: [Math.round(v.blades), v.ghostCa, Math.round(v.coat) - 1],
    // flBuoy()'s own numbers, then flFlare()'s.
    look: v.flare === 3 ? [209 / v.streakW, 0.22 * v.streakLen, 20, v.ghostGap] : [1 / v.streakW, 1.4 * v.streakLen, 20, v.ghostGap],
    style: [v.warmth, v.ghostBack],
  } : null;
  const ghostOval = v.flare === 3 ? v.ghostOval : 1 / squeezeOf(v);
  return { named, ghosts, ghostOn: ghostK > 0, ghostCa: v.ghostCa, ghostOval, rays, stars, flare };
}

/** The dirt on the front glass: a map this wide and high, one byte a point. */
export const GRIME_W = 1024, GRIME_H = 512;
export function lensGrime(): Uint8Array {
  const map = new Float32Array(GRIME_W * GRIME_H);
  let seed = 0x1f123bb5;
  const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
  // Smooth noise from a 64 x 64 lattice: it breaks up every edge.
  const lattice = Float32Array.from({ length: 4096 }, rnd), ease = (t: number) => t * t * (3 - 2 * t);
  const noise = (x: number, y: number) => {
    const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j), at = (a: number, b: number) => lattice[(b & 63) * 64 + (a & 63)];
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
  };
  // One mark: an outline of its own, light in the middle, feathered to nothing.
  const mark = (r: number, k: number, soft: number) => {
    const x = rnd() * GRIME_W, y = rnd() * GRIME_H, long = 1 + 0.9 * rnd(), a = rnd() * 6.283, c = Math.cos(a), n = Math.sin(a);
    const [w2, w3, w5] = [0.3 * rnd(), 0.22 * rnd(), 0.1 * rnd()], [p2, p3, p5] = [6.283 * rnd(), 6.283 * rnd(), 6.283 * rnd()], R = r * long * 1.7, off = rnd() * 60;
    for (let j = Math.max(0, Math.floor(y - R)); j <= Math.min(GRIME_H - 1, y + R); j++) for (let i = Math.max(0, Math.floor(x - R)); i <= Math.min(GRIME_W - 1, x + R); i++) {
      const u = ((i - x) * c + (j - y) * n) / long, v = (j - y) * c - (i - x) * n, t = Math.atan2(v, u);
      const edge = r * (1 + w2 * Math.sin(2 * t + p2) + w3 * Math.sin(3 * t + p3) + w5 * Math.sin(5 * t + p5));
      const d = Math.hypot(u, v) / edge + (soft > 0.6 ? 0.5 * (noise(i * 0.05 + off, j * 0.05) - 0.5) : 0);
      if (d < 1) map[j * GRIME_W + i] += k * ease(Math.min(1, (1 - d) / soft)) * (soft > 0.6 ? 0.45 + 0.75 * noise(i * 0.09, j * 0.09 + off) : 1);
    }
  };
  // Grease in wide faint patches, then drops and dust in three sizes.
  for (let i = 0; i < 16; i++) mark(50 + 70 * rnd(), 0.035 + 0.05 * rnd(), 1);
  for (let i = 0; i < 70; i++) mark(7 + 20 * rnd() ** 2, 0.05 + 0.11 * rnd(), 0.85);
  for (let i = 0; i < 150; i++) mark(2 + 3 * rnd(), 0.08 + 0.16 * rnd(), 0.75);
  for (let i = 0; i < 320; i++) mark(0.9 + 1.1 * rnd(), 0.14 + 0.36 * rnd() ** 2, 0.6);
  return Uint8Array.from(map, x => Math.min(255, x * 255));
}

/** A ray drawn from the highlights: blurs along its angle, each wider, and the share of each in the sum. */
export type LensLine = {
  a: number;
  /** The step of each blur, in pixels, and its light as RGB. */
  px: number[]; rgb: [number, number, number][];
  /** The share of a wide light's own brightness that the line leaves out. */
  area: number;
  /** Woven mesh: the pixels from order to order, the spread of one, and the light of the first LINE_ORDERS. */
  gap: number; fan: number; orders: number[];
};
/** Taps each way in one blur, how fast they fade, and one over their sum. */
export const LINE_TAPS = 6, LINE_FALL = 0.1;
export const LINE_NORM = 1 / Array.from({ length: LINE_TAPS }, (_, i) => 2 * Math.exp(-LINE_FALL * (i + 1) ** 2)).reduce((a, b) => a + b, 1);
/** Blurs in one line at most, and the orders of diffraction it draws. */
export const LINE_STEPS = 6, LINE_ORDERS = 4;
/** The light of a ray at strength 1: for each frame height of highlight, and at a named light. */
const LINE_LIT = 7.3;
export const KEY_RAY = 1.5;
/** The streak's blue, at the source and at the far end. */
export const RAY_BLUE = [[0.5, 0.7, 1], [0.12, 0.36, 1]] as const;
// A blur of step 1 spreads by this many pixels.
const SIGMA = Math.sqrt(0.5 / LINE_FALL);
/** The rays as blurs, for a glare pass h pixels high. Their sum follows rayLight(), so no pass shows. */
export function lensLines(rays: readonly LensRay[], h: number): LensLine[] {
  return rays.map(r => {
    // A wide light blurs its own spikes away, so a window or a white wall draws few.
    const area = r.gap > 0 || r.skirt > 0 ? 0 : 0.85, first = 1.3;
    if (r.gap > 0) {
      const gap = r.gap * h, px = [first, first * 2.6, first * 6.8], bare = { ...r, gap: 0, ca: 0 };
      const part = (n: number) => rayLight(bare, n * r.gap)[1] * LINE_LIT * r.gap * 2.507 * Math.min(0.4, Math.hypot(RAY_ORDER[0] * n, RAY_ORDER[1]));
      const own = part(0) / 2;
      return { a: r.a, px, rgb: [[own, own, own], [own, own, own], [0, 0, 0]], area, gap, fan: 0.28 * r.ca, orders: Array.from({ length: LINE_ORDERS }, (_, i) => part(i + 1)) };
    }
    const last = Math.max(first * 2, r.reach * h * 0.45 / SIGMA), n = Math.min(LINE_STEPS, Math.max(2, 1 + Math.ceil(Math.log(last / first) / Math.log(2.6)))), grow = (last / first) ** (1 / (n - 1));
    const px = Array.from({ length: n }, (_, i) => first * grow ** i), sigma = px.map((_, i) => SIGMA * Math.hypot(...px.slice(0, i + 1)));
    // Find the mix of Gaussians that gives the ray: scale each by its error, again and again.
    const t0 = sigma[0] * 0.5, at = Array.from({ length: 48 }, (_, i) => t0 * (r.reach * h * 1.2 / t0) ** (i / 47)), want = at.map(t => rayLight(r, t / h));
    const bell = at.map(t => sigma.map(q => Math.exp(-t * t / (2 * q * q)) / (2.507 * q)));
    const rgb = px.map(() => [0, 0, 0] as [number, number, number]);
    for (let c = 0; c < 3; c++) {
      let w = sigma.map(q => q * want[0][c]);
      for (let pass = 0; pass < 80; pass++) {
        const have = bell.map(b => b.reduce((sum, x, j) => sum + x * w[j], 1e-12));
        w = w.map((x, j) => {
          let up = 0, all = 0;
          bell.forEach((b, i) => { const share = b[j] / have[i]; up += share * want[i][c] / have[i]; all += share; });
          return all > 0 ? x * up / all : x;
        });
      }
      w.forEach((x, i) => { const b = RAY_BLUE[0][c] + (RAY_BLUE[1][c] - RAY_BLUE[0][c]) * i / (n - 1); rgb[i][c] = x / h * LINE_LIT * (1 + (b - 1) * r.blue); });
    }
    return { a: r.a, px, rgb, area, gap: 0, fan: 0, orders: Array(LINE_ORDERS).fill(0) };
  });
}

/** The glow's pyramid: each level holds the one before it at half size, and level 0 is the bright light. */
export const GLOW_LEVELS = 8;
/** The share of each level in three blurs: diffusion and haze; light on the dirt; halation. w and h are level 0's. */
export type LensGlow = { veil: Float32Array; lit: Float32Array; skin: Float32Array };
export function lensGlow(s: Pick<LensShot, 'mist' | 'haze' | 'smudge' | 'dirt'>, hal: number, reach: number, w: number, h: number): LensGlow {
  const none = () => new Float32Array(GLOW_LEVELS + 1), out = { veil: none(), lit: none(), skin: none() };
  const top = Math.min(GLOW_LEVELS, Math.floor(Math.log2(Math.max(w, h, 2))));
  // A blur of px pixels falls between two levels; level l alone blurs by 0.76 * 2^l.
  const put = (to: Float32Array, px: number, k: number) => {
    const l = Math.min(top, Math.max(1, Math.log2(Math.max(px, 1) / 0.764))), i = Math.min(top - 1, Math.floor(l));
    to[i] += k * (i + 1 - l); to[i + 1] += k * (l - i);
  };
  if (s.mist > 0) for (const [r, k] of [[0.005, 0.1], [0.014, 0.16], [0.035, 0.2], [0.085, 0.22]]) put(out.veil, r * h, k * s.mist);
  if (s.haze > 0) for (const [r, k] of [[0.08, 0.1], [0.22, 0.16]]) put(out.veil, r * h, k * s.haze);
  if (s.smudge > 0) { put(out.lit, 0.047 * s.dirt[1] * w, 0.5); put(out.lit, 0.15 * s.dirt[1] * w, 1.6); }
  // The film base sends light back as a tight core and a wide skirt.
  if (hal > 0) { put(out.skin, 0.95 * reach * w, 0.65); put(out.skin, 2.47 * reach * w, 0.5); }
  return out;
}

/** Where a light at screen UV (0,0 bottom left) shows once the lens has bent the picture: lensWarp() backward. */
export function lensPlace(s: Pick<LensShot, 'dist' | 'distK' | 'bend' | 'fit' | 'wide'>, at: readonly [number, number], asp: number): [number, number] {
  const hd = Math.hypot(asp, 1) / 2, tx = (at[0] - 0.5) * asp / hd, ty = (at[1] - 0.5) / hd, far = Math.hypot(tx, ty);
  if (far < 1e-9) return [0.5, 0.5];
  // Down the light's own line first: walk out to the first crossing, then halve.
  const out = (r: number) => { const [a, b] = lensWarp(s, tx / far * r, ty / far * r); return (a * tx + b * ty) / far; };
  let lo = 0, hi = 0.05;
  while (out(hi) < far && hi < 12) { lo = hi; hi += 0.05; }
  for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (out(m) < far) lo = m; else hi = m; }
  let x = tx / far * hi, y = ty / far * hi;
  // A cylinder bends the line itself: Newton's method takes out what is left.
  for (let i = 0; i < 6 && (s.wide[0] || s.wide[1]); i++) {
    const e = 1e-4, [a, b] = lensWarp(s, x, y), [ax, bx] = lensWarp(s, x + e, y), [ay, by] = lensWarp(s, x, y + e);
    const j = [(ax - a) / e, (ay - a) / e, (bx - b) / e, (by - b) / e], det = j[0] * j[3] - j[1] * j[2];
    if (Math.abs(det) < 1e-6) break;
    x -= ((a - tx) * j[3] - (b - ty) * j[1]) / det;
    y -= ((b - ty) * j[0] - (a - tx) * j[2]) / det;
  }
  return [x * hd / asp + 0.5, y * hd + 0.5];
}

/** Streaks, starbursts and ghosts that the named lights may draw together. */
export const LENS_RAYS = LENS_LIGHTS, LENS_STARS = LENS_LIGHTS * 2, KEY_GHOSTS = LIGHT_GHOSTS * LENS_LIGHTS;
/** Interpolate the coating at squared radius r2. The corner is 1. */
export function ghostChannel(q: FlareShot['ghosts'][number], r2: number, c: number): number {
  if (!q.field.length) return q.rgb[c];
  const last = q.field.length - 1, u = Math.min(1, r2) * last;
  const lo = Math.min(last - 1, Math.floor(u)), a = q.field[lo][c];
  return a + (q.field[lo + 1][c] - a) * (u - lo);
}
/** The named lights, ready for a shader. Every array holds 4 numbers an entry, and serves every frame. */
export type FlarePack = {
  /** Lights, streaks, starbursts and ghosts in use, and whether any light has a formula flare. */
  lights: number; rays: number; stars: number; ghosts: number; formula: boolean;
  /** x, y, radius, strength; kind, half length, turn, size; colour and model, -1 for none. */
  key: Float32Array; at: Float32Array; col: Float32Array;
  /** Veil, streak, ghosts, ring; blades, dispersion, coat, blue; look; warmth, rear ghosts, ghost size, traced; echoes, ghost aspect, wash. */
  amt: Float32Array; opt: Float32Array; look: Float32Array; style: Float32Array; cinema: Float32Array;
  /** A ray: its light, cosine, sine, strength; reach, gap, dispersion, width; falloff, blue, skirt. */
  rayA: Float32Array; rayB: Float32Array; rayC: Float32Array;
  /** A starburst: light, turn, layer, strength; reach, core, skirt, aperture flag. */
  starA: Float32Array; starB: Float32Array;
  /** A ghost: colour and its light; magnification, radius, aspect, penumbra. */
  ghostA: Float32Array; ghostB: Float32Array;
  /** RGB displacement and defocus, then the two rim and two stop shadows. */
  ghostBand: Float32Array; ghostRim: Float32Array; ghostStop: Float32Array;
};
export function flarePack(): FlarePack {
  const v = (n: number) => new Float32Array(n * 4), L = LENS_LIGHTS;
  return {
    lights: 0, rays: 0, stars: 0, ghosts: 0, formula: false, key: v(L), at: v(L), col: v(L), amt: v(L), opt: v(L), look: v(L), style: v(L), cinema: v(L),
    rayA: v(LENS_RAYS), rayB: v(LENS_RAYS), rayC: v(LENS_RAYS), starA: v(LENS_STARS), starB: v(LENS_STARS), ghostA: v(KEY_GHOSTS), ghostB: v(KEY_GHOSTS),
    ghostBand: v(KEY_GHOSTS), ghostRim: v(KEY_GHOSTS), ghostStop: v(KEY_GHOSTS),
  };
}
/**
 * Fills the pack: every light when the lens's own type names lights, else those with a look of their own.
 * layer gives the place of a starburst's picture.
 * kept holds the shot of each own look; the caller empties it when the lens or the frame's shape changes.
 */
export function packFlares(p: FlarePack, s: LensShot, v: LensLook, lights: readonly LensLight[], asp: number, kept: Map<object, FlareShot>, layer: (s: StarSpec) => number): FlarePack {
  p.lights = p.rays = p.stars = p.ghosts = 0;
  p.formula = false;
  for (const l of lights) {
    if (p.lights === LENS_LIGHTS) break;
    if (!(l.k > 0) || !s.named && !l.look) continue;
    let f: FlareShot = s;
    if (l.look) {
      // One light cannot flare as Highlights: it takes the traced lens at its place.
      const o = { ...v, ...l.look };
      f = kept.get(l.look) ?? flareShot({ ...o, flare: o.flare || 1 }, asp);
      kept.set(l.look, f);
    }
    const n = p.lights++, i = n * 4, [x, y] = lensPlace(s, l.at, asp), c = l.col ?? [1, 1, 1], g = f.flare, size = Math.max(0.001, l.size ?? 1);
    const radius = Math.max(0, l.r ?? 0);
    p.key.set([x, y, radius, l.k], i);
    p.at.set([l.len ? 2 : 0, l.len ?? 0, l.turn ?? 0, size * (g?.size ?? 1)], i);
    p.col.set([c[0], c[1], c[2], g ? g.model : -1], i);
    if (g) {
      p.formula = true;
      p.amt.set([g.k[0], g.k[1], g.k[2], g.ring], i);
      p.opt.set([g.optics[0], g.optics[1], g.optics[2], g.tint], i);
      p.look.set(g.look, i);
      p.style.set([g.style[0], g.style[1], g.ghostSize, +g.traced], i);
      p.cinema.set(g.cinema, i);
    }
    for (const r of f.rays) {
      if (p.rays === LENS_RAYS) break;
      const j = p.rays++ * 4;
      p.rayA.set([n, Math.cos(r.a), Math.sin(r.a), r.k * KEY_RAY], j);
      p.rayB.set([r.reach * size, r.gap * size, r.ca, r.w], j);
      p.rayC.set([r.fall[0], r.fall[1], r.blue, r.skirt], j);
    }
    const grow = starGrow(l.k);
    for (const r of f.stars) {
      if (p.stars === LENS_STARS) break;
      const j = p.stars++ * 4;
      // The shader divides by the reach squared: this keeps the light near the centre.
      p.starA.set([n, r.turn, layer(r.spec), r.k / (grow * grow)], j);
      // Resolve the bright core separately from the whole luminous disc.
      const core = Math.hypot(r.blur, radius * 0.09), skirt = Math.hypot(r.blur * 2, radius * 0.55);
      p.starB.set([r.reach * size * grow, core, skirt, r.spec.source === 0 ? 1 : 0], j);
    }
    if (!f.ghostOn) continue;
    const r2 = 4 * (((x - 0.5) * asp) ** 2 + (y - 0.5) ** 2) / (asp * asp + 1);
    for (const q of f.ghosts) {
      if (!(q.rgb[1] > 0)) continue;
      const j = p.ghosts++ * 4;
      // The projected source widens the reflection and dilutes its light.
      const b = q.b * size, spread = radius * Math.abs(q.m) * 2 / Math.hypot(asp, 1);
      const image = Math.hypot(b, spread), gain = (b / image) ** 2;
      for (let c = 0; c < 3; c++) p.ghostA[j + c] = ghostChannel(q, r2, c) * gain;
      p.ghostA[j + 3] = n;
      p.ghostB.set([q.m, image, f.ghostOval, 0.035 + 0.5 * spread / image], j);
      // Preserve small shifts. Limit separation near a focus.
      for (let c = 0; c < 4; c++) {
        const shift = q.band[c] * (c < 2 ? 1 / image : b / image), limit = c < 2 ? 0.55 : 0.28;
        p.ghostBand[j + c] = Math.tanh(shift / limit) * limit * f.ghostCa;
        p.ghostRim[j + c] = q.cuts[c];
        p.ghostStop[j + c] = q.cuts[c + 4];
      }
    }
  }
  return p;
}
