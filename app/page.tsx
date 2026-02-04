'use client';

import { useEffect, useRef, useState, useCallback } from 'react';

interface Bird {
  x: number;
  y: number;
  velocity: number;
}

interface Pipe {
  x: number;
  topHeight: number;
  gap: number;
  passed: boolean;
}

export default function FlappyBirdGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameStarted, setGameStarted] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  
  const gameStateRef = useRef({
    bird: { x: 100, y: 250, velocity: 0 } as Bird,
    pipes: [] as Pipe[],
    frameCount: 0,
    score: 0,
  });

  const CANVAS_WIDTH = 600;
  const CANVAS_HEIGHT = 500;
  const BIRD_SIZE = 30;
  const PIPE_WIDTH = 60;
  const PIPE_GAP = 150;
  const GRAVITY = 0.5;
  const JUMP_STRENGTH = -9;
  const PIPE_SPEED = 3;

  // Load high score from localStorage
  useEffect(() => {
    const savedHighScore = localStorage.getItem('flappyBirdHighScore');
    if (savedHighScore) {
      setHighScore(parseInt(savedHighScore));
    }
  }, []);

  const jump = useCallback(() => {
    if (!gameStarted) {
      setGameStarted(true);
      gameStateRef.current.bird.velocity = JUMP_STRENGTH;
    } else if (!gameOver) {
      gameStateRef.current.bird.velocity = JUMP_STRENGTH;
    }
  }, [gameStarted, gameOver]);

  const resetGame = useCallback(() => {
    gameStateRef.current = {
      bird: { x: 100, y: 250, velocity: 0 },
      pipes: [],
      frameCount: 0,
      score: 0,
    };
    setScore(0);
    setGameOver(false);
    setGameStarted(false);
  }, []);

  const checkCollision = useCallback((bird: Bird, pipes: Pipe[]): boolean => {
    // Check if bird hits ground or ceiling
    if (bird.y + BIRD_SIZE >= CANVAS_HEIGHT || bird.y <= 0) {
      return true;
    }

    // Check collision with pipes
    for (const pipe of pipes) {
      if (
        bird.x + BIRD_SIZE > pipe.x &&
        bird.x < pipe.x + PIPE_WIDTH
      ) {
        if (
          bird.y < pipe.topHeight ||
          bird.y + BIRD_SIZE > pipe.topHeight + pipe.gap
        ) {
          return true;
        }
      }
    }

    return false;
  }, []);

  const gameLoop = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const state = gameStateRef.current;

    // Clear canvas
    ctx.fillStyle = '#87CEEB';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    if (gameStarted && !gameOver) {
      // Update bird
      state.bird.velocity += GRAVITY;
      state.bird.y += state.bird.velocity;

      // Generate pipes
      state.frameCount++;
      if (state.frameCount % 90 === 0) {
        const topHeight = Math.random() * (CANVAS_HEIGHT - PIPE_GAP - 100) + 50;
        state.pipes.push({
          x: CANVAS_WIDTH,
          topHeight,
          gap: PIPE_GAP,
          passed: false,
        });
      }

      // Update pipes
      for (let i = state.pipes.length - 1; i >= 0; i--) {
        state.pipes[i].x -= PIPE_SPEED;

        // Remove off-screen pipes
        if (state.pipes[i].x + PIPE_WIDTH < 0) {
          state.pipes.splice(i, 1);
        } else if (!state.pipes[i].passed && state.pipes[i].x + PIPE_WIDTH < state.bird.x) {
          state.pipes[i].passed = true;
          state.score++;
          setScore(state.score);
        }
      }

      // Check collision
      if (checkCollision(state.bird, state.pipes)) {
        setGameOver(true);
        if (state.score > highScore) {
          setHighScore(state.score);
          localStorage.setItem('flappyBirdHighScore', state.score.toString());
        }
      }
    }

    // Draw pipes
    ctx.fillStyle = '#2E7D32';
    for (const pipe of state.pipes) {
      // Top pipe
      ctx.fillRect(pipe.x, 0, PIPE_WIDTH, pipe.topHeight);
      // Bottom pipe
      ctx.fillRect(
        pipe.x,
        pipe.topHeight + pipe.gap,
        PIPE_WIDTH,
        CANVAS_HEIGHT - pipe.topHeight - pipe.gap
      );

      // Pipe borders
      ctx.strokeStyle = '#1B5E20';
      ctx.lineWidth = 3;
      ctx.strokeRect(pipe.x, 0, PIPE_WIDTH, pipe.topHeight);
      ctx.strokeRect(
        pipe.x,
        pipe.topHeight + pipe.gap,
        PIPE_WIDTH,
        CANVAS_HEIGHT - pipe.topHeight - pipe.gap
      );

      // Pipe caps
      ctx.fillStyle = '#388E3C';
      ctx.fillRect(pipe.x - 5, pipe.topHeight - 20, PIPE_WIDTH + 10, 20);
      ctx.fillRect(pipe.x - 5, pipe.topHeight + pipe.gap, PIPE_WIDTH + 10, 20);
    }

    // Draw bird
    ctx.save();
    ctx.translate(state.bird.x + BIRD_SIZE / 2, state.bird.y + BIRD_SIZE / 2);
    
    // Rotate bird based on velocity
    const rotation = Math.min(Math.max(state.bird.velocity * 0.05, -0.5), 0.5);
    ctx.rotate(rotation);

    // Bird body
    ctx.fillStyle = '#FFD700';
    ctx.beginPath();
    ctx.arc(0, 0, BIRD_SIZE / 2, 0, Math.PI * 2);
    ctx.fill();

    // Bird eye
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(8, -5, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(10, -5, 3, 0, Math.PI * 2);
    ctx.fill();

    // Bird beak
    ctx.fillStyle = '#FF8C00';
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(20, 0);
    ctx.lineTo(10, 5);
    ctx.closePath();
    ctx.fill();

    // Bird wing
    ctx.fillStyle = '#FFA500';
    ctx.beginPath();
    ctx.ellipse(-5, 5, 8, 12, Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Draw ground
    ctx.fillStyle = '#8B4513';
    ctx.fillRect(0, CANVAS_HEIGHT - 20, CANVAS_WIDTH, 20);
    ctx.fillStyle = '#654321';
    for (let i = 0; i < CANVAS_WIDTH; i += 40) {
      ctx.fillRect(i, CANVAS_HEIGHT - 20, 20, 20);
    }
  }, [gameStarted, gameOver, checkCollision, highScore]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const animationId = requestAnimationFrame(function animate() {
      gameLoop();
      requestAnimationFrame(animate);
    });

    return () => cancelAnimationFrame(animationId);
  }, [gameLoop]);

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
  }, [jump, gameOver, resetGame]);

  const handleCanvasClick = () => {
    if (gameOver) {
      resetGame();
    } else {
      jump();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-400 to-blue-600 flex flex-col items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-2xl p-6 md:p-8">
        <h1 className="text-4xl md:text-5xl font-bold text-center mb-2 text-yellow-500 drop-shadow-lg" style={{ textShadow: '3px 3px 0px #FF8C00' }}>
          🐦 Flappy Bird
        </h1>
        
        <div className="flex justify-between items-center mb-4 px-2">
          <div className="text-center">
            <p className="text-sm font-semibold text-gray-600">SCORE</p>
            <p className="text-3xl font-bold text-blue-600">{score}</p>
          </div>
          <div className="text-center">
            <p className="text-sm font-semibold text-gray-600">HIGH SCORE</p>
            <p className="text-3xl font-bold text-purple-600">{highScore}</p>
          </div>
        </div>

        <div className="relative">
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            onClick={handleCanvasClick}
            className="border-4 border-gray-800 rounded-lg cursor-pointer shadow-lg"
          />
          
          {!gameStarted && !gameOver && (
            <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-40 rounded-lg">
              <div className="bg-white p-6 rounded-lg text-center shadow-xl">
                <h2 className="text-2xl font-bold mb-4 text-gray-800">Ready to Play?</h2>
                <p className="text-gray-600 mb-2">Click or press SPACE to jump</p>
                <p className="text-sm text-gray-500">Avoid the pipes!</p>
              </div>
            </div>
          )}

          {gameOver && (
            <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50 rounded-lg">
              <div className="bg-white p-8 rounded-lg text-center shadow-xl transform scale-100 animate-bounce-once">
                <h2 className="text-3xl font-bold mb-4 text-red-600">Game Over!</h2>
                <p className="text-xl mb-2 text-gray-700">Final Score: <span className="font-bold text-blue-600">{score}</span></p>
                {score === highScore && score > 0 && (
                  <p className="text-lg mb-4 text-purple-600 font-semibold">🎉 New High Score! 🎉</p>
                )}
                <button
                  onClick={resetGame}
                  className="bg-blue-500 hover:bg-blue-600 text-white font-bold py-3 px-6 rounded-lg transition-colors duration-200 shadow-lg"
                >
                  Play Again
                </button>
                <p className="text-sm text-gray-500 mt-4">Click or press SPACE</p>
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 text-center text-gray-700">
          <p className="text-sm font-semibold mb-2">HOW TO PLAY</p>
          <div className="flex flex-col md:flex-row gap-4 justify-center items-center text-sm">
            <div className="flex items-center gap-2">
              <span className="bg-gray-200 px-3 py-1 rounded font-mono">SPACE</span>
              <span>or</span>
              <span className="bg-gray-200 px-3 py-1 rounded font-mono">CLICK</span>
              <span>to jump</span>
            </div>
          </div>
        </div>
      </div>

      <footer className="mt-8 text-white text-center">
        <p className="text-sm opacity-80">Built with Next.js, TypeScript & Tailwind CSS</p>
      </footer>
    </div>
  );
}
