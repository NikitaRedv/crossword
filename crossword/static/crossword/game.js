
const topic = JSON.parse(
    document.getElementById("crossword-topic").textContent
);

const crosswords = {
    programming: [
        {
            answer: "PYTHON",
            question: "Мова програмування, на якій написаний Django."
        },
        {
            answer: "HTML",
            question: "Мова розмітки вебсторінок."
        },
        {
            answer: "LOOP",
            question: "Англійське слово для циклу."
        },
        {
            answer: "CODE",
            question: "Програмний код англійською."
        },
        {
            answer: "JAVA",
            question: "Популярна мова програмування, назва якої складається з чотирьох літер."
        },
        {
            answer: "ARRAY",
            question: "Масив англійською."
        }
    ],

    geography: [
        {
            answer: "UKRAINE",
            question: "Україна англійською."
        },
        {
            answer: "EUROPE",
            question: "Європа англійською."
        },
        {
            answer: "OCEAN",
            question: "Океан англійською."
        },
        {
            answer: "AFRICA",
            question: "Африка англійською."
        },
        {
            answer: "ASIA",
            question: "Азія англійською."
        },
        {
            answer: "RIVER",
            question: "Річка англійською."
        }
    ],

    history: [
        {
            answer: "ROME",
            question: "Столиця давньої Римської імперії англійською."
        },
        {
            answer: "EGYPT",
            question: "Давня цивілізація на берегах Нілу англійською."
        },
        {
            answer: "CAESAR",
            question: "Прізвище відомого римського полководця англійською."
        },
        {
            answer: "SPARTA",
            question: "Відоме місто-держава Стародавньої Греції."
        },
        {
            answer: "VIKING",
            question: "Мореплавець і воїн зі Скандинавії англійською."
        },
        {
            answer: "KNIGHT",
            question: "Середньовічний лицар англійською."
        }
    ]
};

const words = crosswords[topic];

const grid = document.getElementById("grid");
const questions = document.getElementById("questions");
const result = document.getElementById("result");

const cells = {};
const board = new Map();
let activeWord = 0;
let isChecked = false;
let gridSize = 10;

function key(row, col) {
    return `${row}-${col}`;
}

function getPositions(word) {
    return [...word.answer].map((letter, i) => ({
        row: word.row + (word.direction === "vertical" ? i : 0),
        col: word.col + (word.direction === "horizontal" ? i : 0),
        letter
    }));
}

function canPlace(answer, row, col, direction) {
    let crossings = 0;
    const dr = direction === "vertical" ? 1 : 0;
    const dc = direction === "horizontal" ? 1 : 0;

    if (board.has(key(row - dr, col - dc)) ||
        board.has(key(row + dr * answer.length,
                      col + dc * answer.length))) {
        return -1;
    }

    for (let i = 0; i < answer.length; i++) {
        const r = row + dr * i;
        const c = col + dc * i;
        const existing = board.get(key(r, c));

        if (existing) {
            if (existing.letter !== answer[i]) return -1;

            if (existing.directions.has(direction)) return -1;

            crossings++;
        } else {
            if (direction === "horizontal") {
                if (board.has(key(r - 1, c)) ||
                    board.has(key(r + 1, c))) return -1;
            } else {
                if (board.has(key(r, c - 1)) ||
                    board.has(key(r, c + 1))) return -1;
            }
        }
    }

    return crossings;
}

function placeWord(word, row, col, direction) {
    word.row = row;
    word.col = col;
    word.direction = direction;
    word.positions = [];

    getPositions(word).forEach(pos => {
        const k = key(pos.row, pos.col);

        if (!board.has(k)) {
            board.set(k, {
                letter: pos.letter,
                directions: new Set()
            });
        }

        board.get(k).directions.add(direction);
        word.positions.push(k);
    });
}


function updateProgress() {
    const allCells = Object.values(cells);
    const filled = allCells.filter(
        cell => cell.value.trim() !== ""
    ).length;

    const percent = allCells.length
        ? Math.round(filled / allCells.length * 100)
        : 0;

    document.getElementById("progress").textContent =
        `Заповнено: ${percent}%`;
}

function generateCrossword() {
    board.clear();

    const first = words[0];
    placeWord(first, 10, 10, "horizontal");

    for (let wi = 1; wi < words.length; wi++) {
        const word = words[wi];
        let best = null;

        for (let i = 0; i < word.answer.length; i++) {
            for (const [position, cell] of board) {
                if (word.answer[i] !== cell.letter) continue;

                const [r, c] = position.split("-").map(Number);

                for (const direction of ["horizontal", "vertical"]) {
                    const row = r -
                        (direction === "vertical" ? i : 0);
                    const col = c -
                        (direction === "horizontal" ? i : 0);

                    const score = canPlace(
                        word.answer, row, col, direction
                    );

                    if (score > 0 &&
                        (!best || score > best.score)) {
                        best = {row, col, direction, score};
                    }
                }
            }
        }

        if (best) {
            placeWord(word, best.row, best.col, best.direction);
        } else {
            word.positions = [];
            console.warn("Не вдалося розмістити:", word.answer);
        }
    }

    // Зсуваємо координати, щоб сітка починалася з нуля
    const placed = words.filter(w => w.positions.length);

    const minRow = Math.min(...placed.map(w => w.row));
    const minCol = Math.min(...placed.map(w => w.col));

    board.clear();

    placed.forEach(word => {
        word.row -= minRow;
        word.col -= minCol;
        word.positions = [];
    });

    placed.forEach(word => {
        placeWord(word, word.row, word.col, word.direction);
    });

    gridSize = Math.max(
        ...placed.flatMap(w => getPositions(w)
            .map(p => Math.max(p.row, p.col)))
    ) + 1;
}

function renderCrossword() {
    grid.innerHTML = "";
    questions.innerHTML = "";

    Object.keys(cells).forEach(k => delete cells[k]);

    grid.style.gridTemplateColumns =
        `repeat(${gridSize}, 42px)`;

    const starts = new Map();

    words.forEach((word, index) => {
        if (!word.positions.length) return;

        const start = word.positions[0];
        if (!starts.has(start)) starts.set(start, []);
        starts.get(start).push(index + 1);

        const p = document.createElement("p");
        p.textContent = `${index + 1}. ${word.question}`;
        p.style.cursor = "pointer";
        p.addEventListener("click", () => selectWord(index));

        questions.appendChild(p);
        word.questionElement = p;
    });

    for (let row = 0; row < gridSize; row++) {
        for (let col = 0; col < gridSize; col++) {
            const k = key(row, col);

            if (!board.has(k)) {
                const empty = document.createElement("div");
                empty.className = "empty";
                grid.appendChild(empty);
                continue;
            }

            const wrapper = document.createElement("div");
            wrapper.style.position = "relative";

            const input = document.createElement("input");
            input.className = "cell";
            input.maxLength = 1;
            input.autocomplete = "off";

            if (starts.has(k)) {
                const number = document.createElement("span");
                number.textContent = starts.get(k).join(",");
                number.style.position = "absolute";
                number.style.top = "2px";
                number.style.left = "3px";
                number.style.fontSize = "10px";
                number.style.color = "#334155";
                number.style.pointerEvents = "none";
                wrapper.appendChild(number);
            }

            input.addEventListener("focus", () => {
                if (!words[activeWord].positions.includes(k)) {
                    activeWord = words.findIndex(
                        w => w.positions.includes(k)
                    );
                }
                highlightWord();
            });

            input.addEventListener("input", () => {
                isChecked = false;
                result.textContent = "";
                input.value = input.value
                    .toUpperCase().replace(/[^A-Z]/g, "");

                result.textContent = "";

                const positions = words[activeWord].positions;
                const index = positions.indexOf(k);

                if (input.value && index >= 0 &&
                    index < positions.length - 1) {
                    cells[positions[index + 1]].focus();
                }

                highlightWord();
            });

            input.addEventListener("keydown", event => {
                if (event.key === "Backspace" && !input.value) {
                    const positions = words[activeWord].positions;
                    const index = positions.indexOf(k);

                    if (index > 0) {
                        const previous = cells[positions[index - 1]];
                        previous.value = "";
                        previous.focus();
                    }
                }
            });

            wrapper.appendChild(input);
            grid.appendChild(wrapper);
            cells[k] = input;
        }
    }

    const firstPlaced = words.findIndex(w => w.positions.length);
    if (firstPlaced !== -1) {
        activeWord = firstPlaced;
        highlightWord();
    }
}

function highlightWord() {
    if (!isChecked) {
        Object.entries(cells).forEach(([k, input]) => {
            input.style.background =
                words[activeWord].positions.includes(k)
                    ? "#bfdbfe" : "white";
        });
    }

    words.forEach((word, index) => {
        if (!word.questionElement) return;

        word.questionElement.style.color =
            index === activeWord ? "#60a5fa" : "#cbd5e1";
        word.questionElement.style.fontWeight =
            index === activeWord ? "bold" : "normal";
    });
}

function selectWord(index) {
    if (!words[index].positions.length) return;

    activeWord = index;
    highlightWord();

    const firstEmpty = words[index].positions.find(
        k => !cells[k].value
    );

    cells[firstEmpty || words[index].positions[0]].focus();
}


function checkAnswers() {
    isChecked = true;
    let correctWords = 0;
    let totalWords = 0;
    let correctLetters = 0;

    const expected = new Map();

    words.forEach(word => {
        if (!word.positions.length) return;

        totalWords++;

        let answer = "";

        word.positions.forEach((k, i) => {
            answer += cells[k].value.toUpperCase();
            expected.set(k, word.answer[i]);
        });

        if (answer === word.answer) {
            correctWords++;
        }
    });

    Object.entries(cells).forEach(([k, input]) => {
        const value = input.value.toUpperCase();
        const correctLetter = expected.get(k);

        if (value === "") {
            input.style.background = "#fde68a";
        } else if (value === correctLetter) {
            input.style.background = "#86efac";
            correctLetters++;
        } else {
            input.style.background = "#fca5a5";
        }
    });

    const totalLetters = Object.keys(cells).length;

    result.innerHTML = `
        <p>Правильних слів: ${correctWords} із ${totalWords}</p>
        <p>Правильних літер: ${correctLetters} із ${totalLetters}</p>
        <p>Результат: ${Math.round(
            correctLetters / totalLetters * 100
        )}%</p>
    `;

    if (correctWords === totalWords && totalWords > 0) {
        result.innerHTML +=
            "<p>🎉 Вітаємо! Кросворд розгадано!</p>";
    }
}

function resetGame() {
    isChecked = false;
    Object.values(cells).forEach(cell => {
        cell.value = "";
    });

    result.textContent = "";
    const first = words.findIndex(w => w.positions.length);
    if (first !== -1) selectWord(first);
}

generateCrossword();
renderCrossword();
