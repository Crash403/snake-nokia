import { useState, useEffect, useCallback, useRef } from "react";

const GRID = 20;
const CELL = 14;
const W = GRID * CELL;
const INIT_SPEED = 220;

const NOKIA_GREEN = "#8bac0f";
const NOKIA_DARK = "#0f380f";
const NOKIA_MID = "#306230";
const NOKIA_LIGHT = "#9bbc0f";
const NOKIA_BG = "#8bac0f";

function useSnakeGame() {
  const [snake, setSnake] = useState([{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }]);
  const [food, setFood] = useState({ x: 15, y: 10 });
  const [dir, setDir] = useState({ x: 1, y: 0 });
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => parseInt(localStorage.getItem("nokia_best") || "0"));
  const [level, setLevel] = useState(1);
  const [status, setStatus] = useState("idle");
  const [speed, setSpeed] = useState(INIT_SPEED);

  const dirRef = useRef({ x: 1, y: 0 });
  const nextDirRef = useRef({ x: 1, y: 0 });
  const snakeRef = useRef(snake);
  const foodRef = useRef(food);
  const scoreRef = useRef(0);
  const levelRef = useRef(1);
  const speedRef = useRef(INIT_SPEED);
  const statusRef = useRef("idle");

  snakeRef.current = snake;
  foodRef.current = food;

  const spawnFood = useCallback((currentSnake) => {
    let pos;
    do {
      pos = { x: Math.floor(Math.random() * GRID), y: Math.floor(Math.random() * GRID) };
    } while (currentSnake.some(s => s.x === pos.x && s.y === pos.y));
    setFood(pos);
    foodRef.current = pos;
    return pos;
  }, []);

  const reset = useCallback(() => {
    const s = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
    setSnake(s);
    snakeRef.current = s;
    dirRef.current = { x: 1, y: 0 };
    nextDirRef.current = { x: 1, y: 0 };
    setDir({ x: 1, y: 0 });
    scoreRef.current = 0;
    levelRef.current = 1;
    speedRef.current = INIT_SPEED;
    setScore(0);
    setLevel(1);
    setSpeed(INIT_SPEED);
    statusRef.current = "playing";
    setStatus("playing");
    spawnFood(s);
  }, [spawnFood]);

  const step = useCallback(() => {
    if (statusRef.current !== "playing") return;
    dirRef.current = { ...nextDirRef.current };
    const head = { x: snakeRef.current[0].x + dirRef.current.x, y: snakeRef.current[0].y + dirRef.current.y };
    if (head.x < 0 || head.x >= GRID || head.y < 0 || head.y >= GRID || snakeRef.current.some(s => s.x === head.x && s.y === head.y)) {
      statusRef.current = "dead";
      setStatus("dead");
      return;
    }
    const ate = head.x === foodRef.current.x && head.y === foodRef.current.y;
    const newSnake = [head, ...snakeRef.current];
    if (!ate) newSnake.pop();
    snakeRef.current = newSnake;
    setSnake([...newSnake]);
    if (ate) {
      scoreRef.current += levelRef.current * 10;
      setScore(scoreRef.current);
      if (scoreRef.current > parseInt(localStorage.getItem("nokia_best") || "0")) {
        localStorage.setItem("nokia_best", scoreRef.current);
        setBest(scoreRef.current);
      }
      const threshold = levelRef.current * 5 * levelRef.current * 10;
      if (scoreRef.current > 0 && scoreRef.current % threshold === 0 && levelRef.current < 9) {
        levelRef.current = Math.min(levelRef.current + 1, 9);
        setLevel(levelRef.current);
        speedRef.current = Math.max(80, INIT_SPEED - (levelRef.current - 1) * 18);
        setSpeed(speedRef.current);
      }
      spawnFood(newSnake);
    }
  }, [spawnFood]);

  useEffect(() => {
    if (status !== "playing") return;
    const interval = setInterval(step, speed);
    return () => clearInterval(interval);
  }, [status, speed, step]);

  const changeDir = useCallback((d) => {
    if (d.x !== -dirRef.current.x || d.y !== -dirRef.current.y) {
      nextDirRef.current = d;
    }
  }, []);

  useEffect(() => {
    const map = {
      ArrowUp: { x: 0, y: -1 }, w: { x: 0, y: -1 }, W: { x: 0, y: -1 },
      ArrowDown: { x: 0, y: 1 }, s: { x: 0, y: 1 }, S: { x: 0, y: 1 },
      ArrowLeft: { x: -1, y: 0 }, a: { x: -1, y: 0 }, A: { x: -1, y: 0 },
      ArrowRight: { x: 1, y: 0 }, d: { x: 1, y: 0 }, D: { x: 1, y: 0 },
    };
    const handler = (e) => {
      if (map[e.key]) { e.preventDefault(); changeDir(map[e.key]); }
      if ((e.key === "Enter" || e.key === " ") && statusRef.current !== "playing") reset();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [changeDir, reset]);

  return { snake, food, score, best, level, status, reset, changeDir };
}

function NokiaScreen({ snake, food, status, score }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = NOKIA_BG;
    ctx.fillRect(0, 0, W, W);

    // Pixel grid
    ctx.fillStyle = NOKIA_MID + "30";
    for (let x = 0; x < GRID; x++) for (let y = 0; y < GRID; y++) {
      ctx.fillRect(x * CELL + CELL / 2 - 0.5, y * CELL + CELL / 2 - 0.5, 1, 1);
    }

    if (status === "idle") {
      ctx.fillStyle = NOKIA_DARK;
      ctx.font = `bold 14px monospace`;
      ctx.textAlign = "center";
      ctx.fillText("SNAKE", W / 2, W / 2 - 14);
      ctx.font = `10px monospace`;
      ctx.fillText("press OK to start", W / 2, W / 2 + 4);
      ctx.fillText("use arrow keys", W / 2, W / 2 + 18);
      return;
    }

    if (status === "dead") {
      ctx.fillStyle = NOKIA_DARK;
      ctx.font = `bold 13px monospace`;
      ctx.textAlign = "center";
      ctx.fillText("GAME OVER", W / 2, W / 2 - 18);
      ctx.font = `10px monospace`;
      ctx.fillText(`score: ${score}`, W / 2, W / 2);
      ctx.fillText("press OK to retry", W / 2, W / 2 + 16);
      // Draw dead snake
      snake.forEach((seg, i) => {
        ctx.fillStyle = i === 0 ? NOKIA_DARK : NOKIA_MID;
        ctx.fillRect(seg.x * CELL + 1, seg.y * CELL + 1, CELL - 2, CELL - 2);
      });
      return;
    }

    // Food — blinking pixel block
    const blink = Math.floor(Date.now() / 300) % 2 === 0;
    if (blink) {
      ctx.fillStyle = NOKIA_DARK;
      ctx.fillRect(food.x * CELL + 2, food.y * CELL + 2, CELL - 4, CELL - 4);
      ctx.fillStyle = NOKIA_BG;
      ctx.fillRect(food.x * CELL + 5, food.y * CELL + 5, CELL - 10, CELL - 10);
    } else {
      ctx.fillStyle = NOKIA_DARK;
      ctx.fillRect(food.x * CELL + 2, food.y * CELL + 2, CELL - 4, CELL - 4);
    }

    // Snake
    snake.forEach((seg, i) => {
      const isHead = i === 0;
      ctx.fillStyle = isHead ? NOKIA_DARK : (i % 2 === 0 ? NOKIA_DARK : NOKIA_MID);
      ctx.fillRect(seg.x * CELL + 1, seg.y * CELL + 1, CELL - 2, CELL - 2);
      if (isHead) {
        ctx.fillStyle = NOKIA_BG;
        ctx.fillRect(seg.x * CELL + 4, seg.y * CELL + 4, 2, 2);
        ctx.fillRect(seg.x * CELL + CELL - 6, seg.y * CELL + 4, 2, 2);
      }
    });
  }, [snake, food, status, score]);

  // Keep food blinking
  const rafRef = useRef();
  useEffect(() => {
    if (status !== "playing") return;
    const animate = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      // Redraw food only
      ctx.fillStyle = NOKIA_BG;
      ctx.fillRect(food.x * CELL, food.y * CELL, CELL, CELL);
      const blink = Math.floor(Date.now() / 300) % 2 === 0;
      if (blink) {
        ctx.fillStyle = NOKIA_DARK;
        ctx.fillRect(food.x * CELL + 2, food.y * CELL + 2, CELL - 4, CELL - 4);
        ctx.fillStyle = NOKIA_BG;
        ctx.fillRect(food.x * CELL + 5, food.y * CELL + 5, CELL - 10, CELL - 10);
      } else {
        ctx.fillStyle = NOKIA_DARK;
        ctx.fillRect(food.x * CELL + 2, food.y * CELL + 2, CELL - 4, CELL - 4);
      }
      rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, [status, food]);

  return (
    <canvas
      ref={canvasRef}
      width={W}
      height={W}
      style={{ display: "block", imageRendering: "pixelated" }}
    />
  );
}

export default function App() {
  const { snake, food, score, best, level, status } = useSnakeGame();

  return (
    <div style={{
      minHeight: "100vh",
      background: NOKIA_DARK,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: "monospace",
      gap: 0,
    }}>
      {/* Header bar */}
      <div style={{
        width: W,
        background: NOKIA_DARK,
        padding: "5px 8px",
        display: "flex",
        justifyContent: "space-between",
        borderBottom: `2px solid ${NOKIA_MID}`,
      }}>
        <span style={{ color: NOKIA_GREEN, fontSize: "11px", letterSpacing: 2 }}>LVL {level}</span>
        <span style={{ color: NOKIA_GREEN, fontSize: "11px", letterSpacing: 4, fontWeight: "bold" }}>SNAKE</span>
        <span style={{ color: NOKIA_GREEN, fontSize: "11px", letterSpacing: 2 }}>{score}</span>
      </div>

      {/* Game canvas */}
      <div style={{ background: NOKIA_BG, lineHeight: 0 }}>
        <NokiaScreen snake={snake} food={food} status={status} score={score} />
      </div>

      {/* Footer bar */}
      <div style={{
        width: W,
        background: NOKIA_DARK,
        padding: "5px 8px",
        display: "flex",
        justifyContent: "space-between",
        borderTop: `2px solid ${NOKIA_MID}`,
      }}>
        <span style={{ color: NOKIA_MID, fontSize: "11px" }}>BEST: {best}</span>
        <span style={{ color: NOKIA_MID, fontSize: "11px" }}>
          {status === "playing" ? "PLAYING" : status === "dead" ? "GAME OVER" : "PRESS ENTER"}
        </span>
      </div>


    </div>
  );
}
