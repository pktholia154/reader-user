/**
 * Safe recursive-descent mathematical expression evaluator for server-rendered
 * SVG function plots. Zero `eval`, zero `new Function`, strictly bounded
 * token grammar supporting x, constants (pi, e), operators (+, -, *, /, ^),
 * unary +/-, parentheses, and safe math functions.
 */

type TokenType = 'NUMBER' | 'IDENT' | 'OP' | 'LPAREN' | 'RPAREN' | 'COMMA' | 'EOF';

interface Token {
  type: TokenType;
  value: string;
}

const ALLOWED_FUNCTIONS: Record<string, (args: number[]) => number> = {
  sin: ([a]) => Math.sin(a),
  cos: ([a]) => Math.cos(a),
  tan: ([a]) => Math.tan(a),
  asin: ([a]) => Math.asin(a),
  acos: ([a]) => Math.acos(a),
  atan: ([a]) => Math.atan(a),
  sinh: ([a]) => Math.sinh(a),
  cosh: ([a]) => Math.cosh(a),
  tanh: ([a]) => Math.tanh(a),
  exp: ([a]) => Math.exp(a),
  log: ([a]) => Math.log10(a),
  ln: ([a]) => Math.log(a),
  sqrt: ([a]) => Math.sqrt(a),
  abs: ([a]) => Math.abs(a),
  floor: ([a]) => Math.floor(a),
  ceil: ([a]) => Math.ceil(a),
  pow: ([a, b]) => Math.pow(a, b),
  min: (args) => Math.min(...args),
  max: (args) => Math.max(...args),
};

const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  e: Math.E,
  tau: Math.PI * 2,
};

function tokenize(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const len = expr.length;

  while (i < len) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      let dotCount = 0;
      while (i < len && /[0-9.]/.test(expr[i])) {
        if (expr[i] === '.') dotCount++;
        if (dotCount > 1) throw new Error('Invalid number literal');
        numStr += expr[i++];
      }
      tokens.push({ type: 'NUMBER', value: numStr });
      continue;
    }

    if (/[a-zA-Z_]/.test(ch)) {
      let ident = '';
      while (i < len && /[a-zA-Z0-9_]/.test(expr[i])) {
        ident += expr[i++];
      }
      tokens.push({ type: 'IDENT', value: ident.toLowerCase() });
      continue;
    }

    if ('+-*/^'.includes(ch)) {
      tokens.push({ type: 'OP', value: ch });
      i++;
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'LPAREN', value: ch });
      i++;
      continue;
    }

    if (ch === ')') {
      tokens.push({ type: 'RPAREN', value: ch });
      i++;
      continue;
    }

    if (ch === ',') {
      tokens.push({ type: 'COMMA', value: ch });
      i++;
      continue;
    }

    throw new Error(`Unsupported token "${ch}" in plot expression`);
  }

  tokens.push({ type: 'EOF', value: '' });
  return tokens;
}

type EvalFn = (x: number) => number;

class RecursiveDescentParser {
  private pos = 0;
  constructor(private readonly tokens: Token[]) {}

  private peek(): Token {
    return this.tokens[this.pos] || { type: 'EOF', value: '' };
  }

  private consume(): Token {
    return this.tokens[this.pos++] || { type: 'EOF', value: '' };
  }

  parse(): EvalFn {
    const fn = this.parseAddSub();
    if (this.peek().type !== 'EOF') {
      throw new Error(`Unexpected trailing token "${this.peek().value}"`);
    }
    return fn;
  }

  private parseAddSub(): EvalFn {
    let left = this.parseMulDiv();
    while (this.peek().type === 'OP' && (this.peek().value === '+' || this.peek().value === '-')) {
      const op = this.consume().value;
      const right = this.parseMulDiv();
      const prevLeft = left;
      left = op === '+' ? (x) => prevLeft(x) + right(x) : (x) => prevLeft(x) - right(x);
    }
    return left;
  }

  private parseMulDiv(): EvalFn {
    let left = this.parseUnary();
    while (
      (this.peek().type === 'OP' && (this.peek().value === '*' || this.peek().value === '/')) ||
      this.peek().type === 'LPAREN' ||
      this.peek().type === 'IDENT'
    ) {
      let op = '*';
      if (this.peek().type === 'OP') {
        op = this.consume().value;
      }
      const right = this.parseUnary();
      const prevLeft = left;
      left = op === '*' ? (x) => prevLeft(x) * right(x) : (x) => prevLeft(x) / right(x);
    }
    return left;
  }

  private parseUnary(): EvalFn {
    if (this.peek().type === 'OP' && (this.peek().value === '+' || this.peek().value === '-')) {
      const op = this.consume().value;
      const operand = this.parseUnary();
      return op === '-' ? (x) => -operand(x) : operand;
    }
    return this.parsePower();
  }

  private parsePower(): EvalFn {
    const base = this.parsePrimary();
    if (this.peek().type === 'OP' && this.peek().value === '^') {
      this.consume();
      const exponent = this.parseUnary();
      return (x) => Math.pow(base(x), exponent(x));
    }
    return base;
  }

  private parsePrimary(): EvalFn {
    const tok = this.peek();

    if (tok.type === 'NUMBER') {
      this.consume();
      const val = Number(tok.value);
      if (Number.isNaN(val)) throw new Error('Invalid number');
      return () => val;
    }

    if (tok.type === 'IDENT') {
      this.consume();
      const name = tok.value;

      if (name === 'x' || name === 't') {
        return (x) => x;
      }

      if (name in CONSTANTS) {
        const c = CONSTANTS[name];
        return () => c;
      }

      if (name in ALLOWED_FUNCTIONS && this.peek().type === 'LPAREN') {
        this.consume(); // '('
        const args: EvalFn[] = [];
        if (this.peek().type !== 'RPAREN') {
          args.push(this.parseAddSub());
          while (this.peek().type === 'COMMA') {
            this.consume();
            args.push(this.parseAddSub());
          }
        }
        if (this.peek().type !== 'RPAREN') {
          throw new Error(`Missing closing parenthesis for ${name}()`);
        }
        this.consume(); // ')'
        const fnImpl = ALLOWED_FUNCTIONS[name];
        return (x) => fnImpl(args.map((argFn) => argFn(x)));
      }

      throw new Error(`Unknown identifier "${name}"`);
    }

    if (tok.type === 'LPAREN') {
      this.consume();
      const inner = this.parseAddSub();
      if (this.peek().type !== 'RPAREN') {
        throw new Error('Missing closing parenthesis');
      }
      this.consume();
      return inner;
    }

    throw new Error(`Unexpected token "${tok.value || tok.type}"`);
  }
}

export function compilePlotExpression(expr: string): EvalFn {
  if (!expr || expr.length > 200) {
    throw new Error('Plot expression is empty or exceeds maximum length');
  }
  const tokens = tokenize(expr);
  const parser = new RecursiveDescentParser(tokens);
  return parser.parse();
}

export interface PlotPoint {
  x: number;
  y: number;
}

export function samplePlotCurve(
  expr: string,
  xMin: number,
  xMax: number,
  samples = 160
): PlotPoint[] {
  const fn = compilePlotExpression(expr);
  const points: PlotPoint[] = [];
  const count = Math.max(20, Math.min(400, samples));
  const step = (xMax - xMin) / (count - 1);

  for (let i = 0; i < count; i++) {
    const x = xMin + i * step;
    const y = fn(x);
    if (Number.isFinite(y) && Math.abs(y) < 1e6) {
      points.push({ x, y });
    }
  }
  return points;
}
