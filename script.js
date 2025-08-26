(() => {
    const boardEl = document.getElementById("board");
    const statusMsg = document.getElementById("statusMsg");
    const diffSel = document.getElementById("difficulty");
    const newBtn = document.getElementById("newGame");
    const playXBtn = document.getElementById("playX");
    const playOBtn = document.getElementById("playO");
    const resetScoresBtn = document.getElementById("resetScores");
    const toast = document.getElementById("toast");

    const scoreYouEl = document.getElementById("scoreYou");
    const scoreDrawEl = document.getElementById("scoreDraw");
    const scoreAIEl = document.getElementById("scoreAI");

    const WIN_LINES = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8],
        [0, 3, 6], [1, 4, 7], [2, 5, 8],
        [0, 4, 8], [2, 4, 6]
    ];

    let board, human = 'X', ai = 'O', gameOver = false;
    let score = { you: 0, draw: 0, ai: 0 };

    function showToast(text) {
        toast.textContent = text;
        toast.classList.add("show");
        setTimeout(() => toast.classList.remove("show"), 1400);
    }

    function initBoard() {
        board = Array(9).fill(null);
        boardEl.innerHTML = "";
        gameOver = false;
        for (let i = 0; i < 9; i++) {
            const cell = document.createElement("button");
            cell.className = "cell";
            cell.setAttribute("data-index", i);
            const span = document.createElement("span");
            cell.appendChild(span);
            cell.addEventListener("click", onCellClick, { once: true });
            boardEl.appendChild(cell);
        }
        render();
        statusMsg.textContent = human === 'X' ? "Your move…" : "AI thinking…";
        if (human === 'O') aiMove();
    }

    function render() {
        [...boardEl.children].forEach((cellEl, i) => {
            const span = cellEl.querySelector("span");
            span.textContent = board[i] || "";
            span.className = board[i] === 'X' ? "x" : board[i] === 'O' ? "o" : "";
        });
    }

    function winner(b) {
        for (const [a, b2, c] of WIN_LINES) {
            if (b[a] && b[a] === b[b2] && b[a] === b[c]) return { mark: b[a], line: [a, b2, c] };
        }
        if (b.every(x => x)) return { mark: 'D', line: [] }; // Draw
        return null;
    }

    function onCellClick(e) {
        if (gameOver) return;
        const idx = +e.currentTarget.getAttribute("data-index");
        if (board[idx]) return;
        board[idx] = human;
        render();
        const w = winner(board);
        if (w) {
            endGame(w);
        } else {
            statusMsg.textContent = "AI thinking…";
            setTimeout(aiMove, 120);
        }
    }

    function availableMoves(b) {
        const idxs = [];
        for (let i = 0; i < 9; i++) if (!b[i]) idxs.push(i);
        return idxs;
    }

    // --- AI levels ---
    function aiMove() {
        if (gameOver) return;
        let move;
        const level = diffSel.value;
        if (level === 'easy') {
            move = pickRandomMove(board);
        } else if (level === 'medium') {
            move = pickMediumMove(board);
        } else {
            move = pickBestMoveMinimax(board, ai, -Infinity, Infinity).index;
        }
        if (move == null) return;
        board[move] = ai;
        render();
        const w = winner(board);
        if (w) {
            endGame(w);
        } else {
            statusMsg.textContent = "Your move…";
        }
    }

    function pickRandomMove(b) {
        const opts = availableMoves(b);
        return opts.length ? opts[Math.floor(Math.random() * opts.length)] : null;
    }

    function pickMediumMove(b) {
        // 1) If AI can win, do it.
        for (const i of availableMoves(b)) {
            const copy = b.slice(); copy[i] = ai;
            if (winner(copy)?.mark === ai) return i;
        }
        // 2) Block human win.
        for (const i of availableMoves(b)) {
            const copy = b.slice(); copy[i] = human;
            if (winner(copy)?.mark === human) return i;
        }
        // 3) Take center if free.
        if (!b[4]) return 4;
        // 4) Take a corner.
        const corners = [0, 2, 6, 8].filter(i => !b[i]);
        if (corners.length) return corners[Math.floor(Math.random() * corners.length)];
        // 5) Else random.
        return pickRandomMove(b);
    }

    function pickBestMoveMinimax(b, player, alpha, beta) {
        const w = winner(b);
        if (w) {
            if (w.mark === ai) return { score: +10 };
            if (w.mark === human) return { score: -10 };
            return { score: 0 };
        }
        const moves = [];
        for (const i of availableMoves(b)) {
            const copy = b.slice();
            copy[i] = player;
            const next = pickBestMoveMinimax(copy, player === ai ? human : ai, alpha, beta);
            const move = { index: i, score: next.score };
            moves.push(move);
            if (player === ai) {
                alpha = Math.max(alpha, move.score);
                if (beta <= alpha) break; // beta cut-off
            } else {
                beta = Math.min(beta, move.score);
                if (beta <= alpha) break; // alpha cut-off
            }
        }
        // Choose best
        let bestMove = null;
        if (player === ai) {
            let bestScore = -Infinity;
            for (const m of moves) {
                if (m.score > bestScore) { bestScore = m.score; bestMove = m; }
            }
        } else {
            let bestScore = +Infinity;
            for (const m of moves) {
                if (m.score < bestScore) { bestScore = m.score; bestMove = m; }
            }
        }
        // Slight randomness to avoid same path when multiple equal best moves
        const equal = moves.filter(m => m.score === bestMove.score);
        return equal.length ? equal[Math.floor(Math.random() * equal.length)] : bestMove;
    }

    function endGame(res) {
        gameOver = true;
        const cells = [...boardEl.children];
        if (res.mark === 'D') {
            statusMsg.innerHTML = `<span class="draw">Draw!</span> Start a new game.`;
            score.draw++; scoreDrawEl.textContent = score.draw;
            showToast("It's a draw.");
        } else {
            const isHuman = res.mark === human;
            const [a, b, c] = res.line;
            for (const i of [a, b, c]) if (cells[i]) cells[i].style.outline = `3px solid ${isHuman ? '#16a34a' : '#dc2626'}`;
            if (isHuman) {
                statusMsg.innerHTML = `<span class="win">You win!</span> Nice play.`;
                score.you++; scoreYouEl.textContent = score.you;
                showToast("You won! 🎉");
            } else {
                statusMsg.innerHTML = `<span class="loss">AI wins.</span> Try again.`;
                score.ai++; scoreAIEl.textContent = score.ai;
                showToast("AI took the round.");
            }
        }
    }

    // Controls
    newBtn.addEventListener("click", initBoard);
    playXBtn.addEventListener("click", () => { human = 'X'; ai = 'O'; initBoard(); showToast("You are X"); });
    playOBtn.addEventListener("click", () => { human = 'O'; ai = 'X'; initBoard(); showToast("You are O"); });
    resetScoresBtn.addEventListener("click", () => {
        score = { you: 0, draw: 0, ai: 0 };
        scoreYouEl.textContent = "0";
        scoreDrawEl.textContent = "0";
        scoreAIEl.textContent = "0";
        showToast("Scores reset");
    });

    // Start
    initBoard();
})();