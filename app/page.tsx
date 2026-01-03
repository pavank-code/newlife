'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

interface Bird {
  x: number;
  y: number;
  velocity: number;
}

interface Pipe {
  x: number;
  topHeight: number;
  gap: number;
}

export default function FlappyBird() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameStarted, setGameStarted] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [highScore, setHighScore] = useState(() => {
    const savedHighScore = typeof window !== 'undefined' 
      ? localStorage.getItem('flappyBirdHighScore') 
      : null;
    return savedHighScore ? parseInt(savedHighScore, 10) : 0;
  });

  const gameStateRef = useRef({
    bird: { x: 100, y: 250, velocity: 0 } as Bird,
    pipes: [] as Pipe[],
    frameCount: 0,
    score: 0,
  });

  const CANVAS_WIDTH = 400;
  const CANVAS_HEIGHT = 600;
  const BIRD_SIZE = 30;
  const PIPE_WIDTH = 60;
  const PIPE_GAP = 150;
  const GRAVITY = 0.5;
  const JUMP_STRENGTH = -8;
  const PIPE_SPEED = 2;
  const PIPE_FREQUENCY = 90;

  const resetGame = useCallback(() => {
    gameStateRef.current = {
      bird: { x: 100, y: 250, velocity: 0 },
      pipes: [],
      frameCount: 0,
      score: 0,
    };
    setGameOver(false);
    setGameStarted(false);
  }, []);

  const jump = useCallback(() => {
    if (!gameStarted) {
      setGameStarted(true);
    }
    if (!gameOver) {
      gameStateRef.current.bird.velocity = JUMP_STRENGTH;
    }
  }, [gameStarted, gameOver, JUMP_STRENGTH]);

  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        if (gameOver) {
          resetGame();
        } else {
          jump();
        }
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [gameOver, resetGame, jump]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;

    const drawBird = (bird: Bird) => {
      ctx.fillStyle = '#FFD700';
      ctx.beginPath();
      ctx.arc(bird.x, bird.y, BIRD_SIZE / 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFA500';
      ctx.beginPath();
      ctx.moveTo(bird.x - BIRD_SIZE / 2, bird.y);
      ctx.lineTo(bird.x - BIRD_SIZE / 2 - 10, bird.y - 5);
      ctx.lineTo(bird.x - BIRD_SIZE / 2 - 10, bird.y + 5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.arc(bird.x + 5, bird.y - 5, 3, 0, Math.PI * 2);
      ctx.fill();
    };

    const drawPipe = (pipe: Pipe) => {
      ctx.fillStyle = '#2ECC40';
      ctx.fillRect(pipe.x, 0, PIPE_WIDTH, pipe.topHeight);
      ctx.fillRect(
        pipe.x,
        pipe.topHeight + PIPE_GAP,
        PIPE_WIDTH,
        CANVAS_HEIGHT - pipe.topHeight - PIPE_GAP
      );

      ctx.strokeStyle = '#228B22';
      ctx.lineWidth = 3;
      ctx.strokeRect(pipe.x, 0, PIPE_WIDTH, pipe.topHeight);
      ctx.strokeRect(
        pipe.x,
        pipe.topHeight + PIPE_GAP,
        PIPE_WIDTH,
        CANVAS_HEIGHT - pipe.topHeight - PIPE_GAP
      );

      ctx.fillStyle = '#228B22';
      ctx.fillRect(pipe.x - 5, pipe.topHeight - 25, PIPE_WIDTH + 10, 25);
      ctx.fillRect(pipe.x - 5, pipe.topHeight + PIPE_GAP, PIPE_WIDTH + 10, 25);
    };

    const checkCollision = (bird: Bird, pipes: Pipe[]): boolean => {
      if (bird.y - BIRD_SIZE / 2 <= 0 || bird.y + BIRD_SIZE / 2 >= CANVAS_HEIGHT) {
        return true;
      }

      for (const pipe of pipes) {
        if (
          bird.x + BIRD_SIZE / 2 > pipe.x &&
          bird.x - BIRD_SIZE / 2 < pipe.x + PIPE_WIDTH
        ) {
          if (
            bird.y - BIRD_SIZE / 2 < pipe.topHeight ||
            bird.y + BIRD_SIZE / 2 > pipe.topHeight + PIPE_GAP
          ) {
            return true;
          }
        }
      }

      return false;
    };

    const gameLoop = () => {
      const state = gameStateRef.current;

      ctx.fillStyle = '#87CEEB';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      if (gameStarted && !gameOver) {
        state.bird.velocity += GRAVITY;
        state.bird.y += state.bird.velocity;

        state.frameCount++;

        if (state.frameCount % PIPE_FREQUENCY === 0) {
          const minHeight = 50;
          const maxHeight = CANVAS_HEIGHT - PIPE_GAP - 50;
          const topHeight = Math.random() * (maxHeight - minHeight) + minHeight;
          state.pipes.push({
            x: CANVAS_WIDTH,
            topHeight,
            gap: PIPE_GAP,
          });
        }

        state.pipes.forEach((pipe) => {
          pipe.x -= PIPE_SPEED;
        });

        state.pipes = state.pipes.filter((pipe) => pipe.x + PIPE_WIDTH > 0);

        state.pipes.forEach((pipe) => {
          if (pipe.x + PIPE_WIDTH === state.bird.x && !gameOver) {
            state.score++;
          }
        });

        if (checkCollision(state.bird, state.pipes)) {
          setGameOver(true);
          if (state.score > highScore) {
            setHighScore(state.score);
            localStorage.setItem('flappyBirdHighScore', state.score.toString());
          }
        }
      }

      state.pipes.forEach(drawPipe);
      drawBird(state.bird);

      ctx.fillStyle = '#000';
      ctx.font = 'bold 32px Arial';
      ctx.fillText(`Score: ${state.score}`, 10, 40);

      if (!gameStarted) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(0, CANVAS_HEIGHT / 2 - 60, CANVAS_WIDTH, 120);
        ctx.fillStyle = '#FFF';
        ctx.font = 'bold 24px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('Press SPACE or Click to Start', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 10);
        ctx.font = '18px Arial';
        ctx.fillText('Space or Click to Flap', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 20);
        ctx.textAlign = 'left';
      }

      if (gameOver) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, CANVAS_HEIGHT / 2 - 100, CANVAS_WIDTH, 200);
        ctx.fillStyle = '#FFF';
        ctx.font = 'bold 36px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('Game Over!', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 40);
        ctx.font = '24px Arial';
        ctx.fillText(`Score: ${state.score}`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
        ctx.fillText(`High Score: ${highScore > state.score ? highScore : state.score}`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 35);
        ctx.font = '18px Arial';
        ctx.fillText('Press SPACE or Click to Restart', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 70);
        ctx.textAlign = 'left';
      }

      animationFrameId = requestAnimationFrame(gameLoop);
    };

    gameLoop();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [gameStarted, gameOver, highScore, CANVAS_WIDTH, CANVAS_HEIGHT, BIRD_SIZE, PIPE_WIDTH, PIPE_GAP, GRAVITY, PIPE_SPEED, PIPE_FREQUENCY]);

  const handleCanvasClick = useCallback(() => {
    if (gameOver) {
      resetGame();
    } else {
      jump();
    }
  }, [gameOver, resetGame, jump]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-blue-400 to-blue-600 font-sans">
      <div className="flex flex-col items-center gap-6 p-4">
        <h1 className="text-5xl font-bold text-white drop-shadow-lg">
          Flappy Bird
        </h1>
        <div className="rounded-lg shadow-2xl overflow-hidden border-4 border-yellow-500">
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            onClick={handleCanvasClick}
            className="cursor-pointer block"
          />
        </div>
        <div className="bg-white bg-opacity-90 rounded-lg px-6 py-3 shadow-lg">
          <p className="text-lg text-gray-800">
            <span className="font-bold">High Score:</span> {highScore}
          </p>
        </div>
        <div className="text-center text-white bg-black bg-opacity-30 rounded-lg px-6 py-3">
          <p className="text-sm">
            <span className="font-bold">Controls:</span> Press SPACE or Click to flap
          </p>
        </div>
      </div>
    </div>
  );
}
