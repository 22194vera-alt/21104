import { Game } from './game.js';

window.addEventListener('DOMContentLoaded', () => {
    const game = new Game('game-canvas');
    
    const gameOver = document.getElementById('game-over');
    const restartButton = document.getElementById('restart-button');

    // 直接開始遊戲
    game.start();

    restartButton.addEventListener('click', () => {
        gameOver.classList.add('hidden');
        game.start();
    });

    // 處理視窗大小調整 (如果需要)
    window.addEventListener('resize', () => {
        // 這裡可以加入響應式 Canvas 邏輯
    });
});
