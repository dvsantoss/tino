const WIDTH = 120;
const TOP = 4;
const BOTTOM = 36;

const round = (value: number) => Math.round(value * 100) / 100;

// Caminho no viewBox 0 0 120 40, na escala da própria série; série constante vira reta no meio
export function sparklinePath(values: number[]): string {
  if (values.length === 0) return '';
  const min = Math.min(...values);
  const max = Math.max(...values);
  const step = values.length > 1 ? WIDTH / (values.length - 1) : 0;

  return values
    .map((value, index) => {
      const y =
        max === min ? (TOP + BOTTOM) / 2 : BOTTOM - ((value - min) / (max - min)) * (BOTTOM - TOP);
      return `${index === 0 ? 'M' : 'L'}${round(index * step)} ${round(y)}`;
    })
    .join(' ');
}
