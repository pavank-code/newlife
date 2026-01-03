'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

interface Bird {
  x: number;
  y: number;
  velocity: number;
  rotation: number;
}

interface Pipe {
  x: number;
  topHeight: number;
  gap: number;
  scored: boolean;
}

interface Cloud {
  x: number;
  y: number;
  speed: number;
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
    bird: { x: 100, y: 250, velocity: 0, rotation: 0 } as Bird,
    pipes: [] as Pipe[],
    clouds: [] as Cloud[],
    frameCount: 0,
    score: 0,
    groundOffset: 0,
  });

  const CANVAS_WIDTH = 480;
  const CANVAS_HEIGHT = 640;
  const BIRD_SIZE = 28;
  const PIPE_WIDTH = 70;
  const PIPE_GAP = 180;
  const GRAVITY = 0.35;
  const JUMP_STRENGTH = -6.5;
  const MAX_FALL_SPEED = 8;
  const PIPE_SPEED = 2.5;
  const PIPE_FREQUENCY = 110;
  const GROUND_HEIGHT = 80;

  const resetGame = useCallback(() => {
    gameStateRef.current = {
      bird: { x: 100, y: 250, velocity: 0, rotation: 0 },
      pipes: [],
      clouds: Array.from({ length: 3 }, (_, i) => ({
        x: i * 200 + Math.random() * 100,
        y: Math.random() * 200 + 50,
        speed: 0.3 + Math.random() * 0.2,
      })),
      frameCount: 0,
      score: 0,
      groundOffset: 0,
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

    ctx.imageSmoothingEnabled = false;

    let animationFrameId: number;

    const drawPixelRect = (x: number, y: number, w: number, h: number, color: string) => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
    };

    const drawCloud = (cloud: Cloud) => {
      const x = Math.floor(cloud.x);
      const y = Math.floor(cloud.y);
      
      drawPixelRect(x + 8, y, 16, 8, '#FFFFFF');
      drawPixelRect(x, y + 8, 32, 8, '#FFFFFF');
      drawPixelRect(x + 8, y + 16, 16, 8, '#FFFFFF');
    };

    const drawBird = (bird: Bird) => {
      ctx.save();
      ctx.translate(bird.x, bird.y);
      ctx.rotate((bird.rotation * Math.PI) / 180);

      const birdX = -BIRD_SIZE / 2;
      const birdY = -BIRD_SIZE / 2;

      drawPixelRect(birdX + 4, birdY, 16, 4, '#000000');
      drawPixelRect(birdX, birdY + 4, 24, 16, '#FFD700');
      drawPixelRect(birdX + 4, birdY + 20, 16, 4, '#000000');

      drawPixelRect(birdX + 20, birdY + 4, 8, 4, '#FFFFFF');
      drawPixelRect(birdX + 24, birdY + 8, 4, 4, '#000000');

      drawPixelRect(birdX - 8, birdY + 8, 8, 4, '#FFA500');
      drawPixelRect(birdX - 12, birdY + 12, 4, 4, '#FFA500');

      drawPixelRect(birdX + 4, birdY + 12, 8, 4, '#FF6B6B');
      
      const wingOffset = Math.sin(Date.now() / 100) * 4;
      drawPixelRect(birdX - 4, birdY + 16 + wingOffset, 8, 4, '#FFB900');

      ctx.restore();
    };

    const drawPipe = (pipe: Pipe) => {
      const pipeX = Math.floor(pipe.x);
      const topPipeBottom = Math.floor(pipe.topHeight);
      const bottomPipeTop = topPipeBottom + PIPE_GAP;

      const pipeBodyColor = '#5CB85C';
      const pipeDarkColor = '#449D44';
      const pipeHighlightColor = '#6FD86F';

      drawPixelRect(pipeX, 0, PIPE_WIDTH, topPipeBottom - 24, pipeBodyColor);
      drawPixelRect(pipeX, 0, 4, topPipeBottom - 24, pipeHighlightColor);
      drawPixelRect(pipeX + PIPE_WIDTH - 4, 0, 4, topPipeBottom - 24, pipeDarkColor);

      drawPixelRect(pipeX - 4, topPipeBottom - 24, PIPE_WIDTH + 8, 24, pipeBodyColor);
      drawPixelRect(pipeX - 4, topPipeBottom - 24, 4, 24, pipeHighlightColor);
      drawPixelRect(pipeX + PIPE_WIDTH + 4, topPipeBottom - 24, 4, 24, pipeDarkColor);
      drawPixelRect(pipeX - 4, topPipeBottom - 4, PIPE_WIDTH + 8, 4, pipeDarkColor);

      drawPixelRect(pipeX, bottomPipeTop, PIPE_WIDTH, CANVAS_HEIGHT - bottomPipeTop - GROUND_HEIGHT, pipeBodyColor);
      drawPixelRect(pipeX, bottomPipeTop, 4, CANVAS_HEIGHT - bottomPipeTop - GROUND_HEIGHT, pipeHighlightColor);
      drawPixelRect(pipeX + PIPE_WIDTH - 4, bottomPipeTop, 4, CANVAS_HEIGHT - bottomPipeTop - GROUND_HEIGHT, pipeDarkColor);

      drawPixelRect(pipeX - 4, bottomPipeTop, PIPE_WIDTH + 8, 24, pipeBodyColor);
      drawPixelRect(pipeX - 4, bottomPipeTop, 4, 24, pipeHighlightColor);
      drawPixelRect(pipeX + PIPE_WIDTH + 4, bottomPipeTop, 4, 24, pipeDarkColor);
      drawPixelRect(pipeX - 4, bottomPipeTop, PIPE_WIDTH + 8, 4, pipeDarkColor);
    };

    const drawGround = (offset: number) => {
      const groundY = CANVAS_HEIGHT - GROUND_HEIGHT;
      
      drawPixelRect(0, groundY, CANVAS_WIDTH, GROUND_HEIGHT, '#DEB887');

      for (let x = 0; x < CANVAS_WIDTH + 16; x += 16) {
        const xPos = (x - offset) % CANVAS_WIDTH;
        if (xPos < CANVAS_WIDTH) {
          drawPixelRect(xPos, groundY, 16, 8, '#D2A679');
          drawPixelRect(xPos + 4, groundY + 8, 8, 8, '#8B7355');
          drawPixelRect(xPos + 8, groundY + 16, 4, 4, '#654321');
        }
      }

      drawPixelRect(0, groundY + 32, CANVAS_WIDTH, GROUND_HEIGHT - 32, '#8B4513');
    };

    const drawBackground = () => {
      const gradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
      gradient.addColorStop(0, '#4EC0CA');
      gradient.addColorStop(0.7, '#87CEEB');
      gradient.addColorStop(1, '#B0E0E6');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      for (let i = 0; i < 50; i++) {
        const x = (i * 100 + Date.now() / 50) % CANVAS_WIDTH;
        const y = (i * 37) % (CANVAS_HEIGHT - GROUND_HEIGHT);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.fillRect(Math.floor(x), Math.floor(y), 2, 2);
      }
    };

    const checkCollision = (bird: Bird, pipes: Pipe[]): boolean => {
      const birdLeft = bird.x - BIRD_SIZE / 2 + 4;
      const birdRight = bird.x + BIRD_SIZE / 2 - 4;
      const birdTop = bird.y - BIRD_SIZE / 2 + 4;
      const birdBottom = bird.y + BIRD_SIZE / 2 - 4;

      if (birdTop <= 0 || birdBottom >= CANVAS_HEIGHT - GROUND_HEIGHT) {
        return true;
      }

      for (const pipe of pipes) {
        if (birdRight > pipe.x + 8 && birdLeft < pipe.x + PIPE_WIDTH - 8) {
          if (birdTop < pipe.topHeight - 8 || birdBottom > pipe.topHeight + PIPE_GAP + 8) {
            return true;
          }
        }
      }

      return false;
    };

    const drawPixelText = (text: string, x: number, y: number, size: number, color: string, outline = false) => {
      ctx.font = `bold ${size}px monospace`;
      ctx.textAlign = 'center';
      
      if (outline) {
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 4;
        ctx.strokeText(text, x, y);
      }
      
      ctx.fillStyle = color;
      ctx.fillText(text, x, y);
    };

    const gameLoop = () => {
      const state = gameStateRef.current;

      drawBackground();

      state.clouds.forEach((cloud) => {
        if (gameStarted && !gameOver) {
          cloud.x -= cloud.speed;
          if (cloud.x < -50) {
            cloud.x = CANVAS_WIDTH + 50;
            cloud.y = Math.random() * 200 + 50;
          }
        }
        drawCloud(cloud);
      });

      if (gameStarted && !gameOver) {
        state.bird.velocity += GRAVITY;
        state.bird.velocity = Math.min(state.bird.velocity, MAX_FALL_SPEED);
        state.bird.y += state.bird.velocity;

        state.bird.rotation = Math.min(Math.max(state.bird.velocity * 3, -30), 90);

        state.frameCount++;

        if (state.frameCount % PIPE_FREQUENCY === 0) {
          const minHeight = 100;
          const maxHeight = CANVAS_HEIGHT - PIPE_GAP - GROUND_HEIGHT - 100;
          const topHeight = Math.random() * (maxHeight - minHeight) + minHeight;
          state.pipes.push({
            x: CANVAS_WIDTH,
            topHeight,
            gap: PIPE_GAP,
            scored: false,
          });
        }

        state.pipes.forEach((pipe) => {
          pipe.x -= PIPE_SPEED;
          
          if (!pipe.scored && pipe.x + PIPE_WIDTH < state.bird.x) {
            pipe.scored = true;
            state.score++;
          }
        });

        state.pipes = state.pipes.filter((pipe) => pipe.x + PIPE_WIDTH > -50);

        state.groundOffset = (state.groundOffset + PIPE_SPEED) % 16;

        if (checkCollision(state.bird, state.pipes)) {
          setGameOver(true);
          if (state.score > highScore) {
            setHighScore(state.score);
            localStorage.setItem('flappyBirdHighScore', state.score.toString());
          }
        }
      } else if (!gameStarted) {
        state.bird.y = 250 + Math.sin(Date.now() / 300) * 15;
        state.bird.rotation = 0;
      }

      state.pipes.forEach(drawPipe);
      drawBird(state.bird);
      drawGround(state.groundOffset);

      drawPixelText(`${state.score}`, CANVAS_WIDTH / 2, 60, 48, '#FFFFFF', true);

      if (!gameStarted) {
        const boxX = CANVAS_WIDTH / 2 - 150;
        const boxY = CANVAS_HEIGHT / 2 - 80;
        
        drawPixelRect(boxX, boxY, 300, 160, 'rgba(0, 0, 0, 0.7)');
        drawPixelRect(boxX + 4, boxY + 4, 292, 152, 'rgba(255, 255, 255, 0.1)');
        
        drawPixelText('FLAPPY BIRD', CANVAS_WIDTH / 2, boxY + 50, 32, '#FFD700', true);
        drawPixelText('Press SPACE or Click', CANVAS_WIDTH / 2, boxY + 90, 18, '#FFFFFF');
        drawPixelText('to Start!', CANVAS_WIDTH / 2, boxY + 115, 18, '#FFFFFF');
      }

      if (gameOver) {
        const boxX = CANVAS_WIDTH / 2 - 150;
        const boxY = CANVAS_HEIGHT / 2 - 120;
        
        drawPixelRect(boxX, boxY, 300, 240, 'rgba(0, 0, 0, 0.85)');
        drawPixelRect(boxX + 4, boxY + 4, 292, 232, 'rgba(255, 255, 255, 0.1)');
        
        drawPixelText('GAME OVER', CANVAS_WIDTH / 2, boxY + 50, 36, '#FF6B6B', true);
        drawPixelText(`Score: ${state.score}`, CANVAS_WIDTH / 2, boxY + 100, 24, '#FFD700');
        drawPixelText(`Best: ${Math.max(highScore, state.score)}`, CANVAS_WIDTH / 2, boxY + 135, 24, '#4EC0CA');
        
        drawPixelRect(boxX + 60, boxY + 170, 180, 40, '#5CB85C');
        drawPixelRect(boxX + 64, boxY + 174, 172, 32, '#6FD86F');
        drawPixelText('PLAY AGAIN', CANVAS_WIDTH / 2, boxY + 197, 18, '#FFFFFF', true);
      }

      animationFrameId = requestAnimationFrame(gameLoop);
    };

    gameLoop();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [gameStarted, gameOver, highScore, CANVAS_WIDTH, CANVAS_HEIGHT, BIRD_SIZE, PIPE_WIDTH, PIPE_GAP, GRAVITY, PIPE_SPEED, PIPE_FREQUENCY, MAX_FALL_SPEED, JUMP_STRENGTH, GROUND_HEIGHT]);

  const handleCanvasClick = useCallback(() => {
    if (gameOver) {
      resetGame();
    } else {
      jump();
    }
  }, [gameOver, resetGame, jump]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 font-mono">
      <div className="flex flex-col items-center gap-6 p-4">
        <div className="text-center mb-4">
          <h1 className="text-6xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-yellow-400 to-pink-400 drop-shadow-[0_0_15px_rgba(255,255,255,0.5)] mb-2 tracking-wider">
            FLAPPY BIRD
          </h1>
          <p className="text-cyan-300 text-sm tracking-widest">PIXEL EDITION</p>
        </div>
        
        <div 
          className="relative rounded-xl overflow-hidden shadow-[0_0_50px_rgba(78,192,202,0.5)] border-4 border-cyan-400"
          style={{
            imageRendering: 'pixelated',
          }}
        >
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            onClick={handleCanvasClick}
            className="cursor-pointer block"
            style={{
              imageRendering: 'pixelated',
            }}
          />
          <div className="absolute top-0 left-0 w-full h-full pointer-events-none border-4 border-transparent shadow-[inset_0_0_30px_rgba(0,0,0,0.3)]"></div>
        </div>

        <div className="flex gap-4 w-full max-w-md">
          <div className="flex-1 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-lg px-6 py-4 shadow-lg border-2 border-cyan-300">
            <p className="text-center">
              <span className="block text-xs text-cyan-100 mb-1 tracking-wider">HIGH SCORE</span>
              <span className="block text-3xl font-bold text-white">{highScore}</span>
            </p>
          </div>
          <div className="flex-1 bg-gradient-to-br from-purple-500 to-pink-600 rounded-lg px-6 py-4 shadow-lg border-2 border-purple-300">
            <p className="text-center">
              <span className="block text-xs text-purple-100 mb-1 tracking-wider">CONTROLS</span>
              <span className="block text-sm font-bold text-white">SPACE / CLICK</span>
            </p>
          </div>
        </div>

        <div className="bg-black bg-opacity-50 backdrop-blur-sm rounded-lg px-6 py-3 border border-cyan-500 max-w-md">
          <p className="text-center text-cyan-300 text-xs tracking-wider">
            🎮 Better physics • Pixel art style • Less frustrating!
          </p>
        </div>
      </div>
    </div>
  );
}
