// Exact current coordinate algorithm. Units are CSS pixels.
const WE_FLAG_MASTER = 'M 44.850 38.597 C 46.818 27.119 57.719 17.814 69.197 17.814 L 208.741 17.814 C 212.020 17.814 214.223 20.473 213.661 23.752 L 187.187 178.141 C 185.219 189.619 174.318 198.924 162.840 198.924 L 23.297 198.924 C 20.017 198.924 17.814 196.265 18.377 192.986 Z';
function flagOutline(width, height) {
  const tangent = Math.tan(9.73 * Math.PI / 180);
  const cornerHeight = Math.min(height, 52);
  const scale = cornerHeight / 181.110;
  const extraHeight = height - cornerHeight;
  const lean = extraHeight * tangent;
  const extraWidth = width - 195.4593478 * scale - lean;
  // Adapt the straight spans; never stretch or swap the original corner shapes.
  return WE_FLAG_MASTER.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, a, b) => {
    const px = +a, py = +b, bottom = py >= 100;
    const x = (px - 18.2891851) * scale + (bottom ? 0 : lean) + (px >= 100 ? extraWidth : 0);
    const y = (py - 17.814) * scale + (bottom ? extraHeight : 0);
    return `${x.toFixed(3)} ${y.toFixed(3)}`;
  });
}
