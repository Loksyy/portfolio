const terminalContent = document.querySelector(".terminal-content");
const text = "$ npm run Yacine-ELMahdi";

let i = 0;
const type = () => {
    if (i < text.length) {
        document.getElementById("typed-text").innerHTML += text.charAt(i);
        i++;
        setTimeout(type, 50);
    }
};
if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.getElementById('typed-text').textContent = text;
} else {
    type();
}

function displayHelp() {
    const cmds = [
        { command: "help", description: "display this message" },
        { command: "ls", description: "list directory content" },
        { command: "cat", description: "print file content" },
        { command: "cd [..]", description: "open directory" },
        { command: "clear", description: "clear the terminal screen <Ctrl>+<L>" }
    ];

    const terminalContent = document.querySelector(".terminal-content");
    const firstP = terminalContent.firstElementChild;

    terminalContent.innerHTML = "";
    terminalContent.appendChild(firstP);

    cmds.forEach(cmd => {
        const p = document.createElement("p");
        p.textContent = `${cmd.command} : ${cmd.description}`;
        terminalContent.appendChild(p);
    });

    inputFocus();
}


function displayLS() {
    const dir = {
        size: "total 24K",
        website: "drwx--x--x  2 loksy loksy 4096 Jan  5 08:21 website.txt",
        about: "drwx--x--x  2 loksy loksy 4096 Jan  5 08:21 about.txt",
        projects: "drwx--x--x  2 loksy loksy 4096 Jan  5 08:21 projects",
        blog: "drwx--x--x  2 loksy loksy 4096 Feb  2 15:57 blog",
        cv: "drwx--x--x  2 loksy loksy 4096 Feb  2 15:57 cv",
        linkedin: "drwx--x--x  2 loksy loksy 4096 Feb  2 15:57 linkedin",

    };

    const terminalContent = document.querySelector(".terminal-content");
    const firstP = terminalContent.firstElementChild;

    terminalContent.innerHTML = "";
    terminalContent.appendChild(firstP);

    const p = document.createElement("p");
    p.textContent = dir.size;
    terminalContent.appendChild(p);

    for (const key in dir) {
        if (key === "size") {
            continue;
        }
        const p = document.createElement("p");
        const lastWord = dir[key].split(" ").pop();
        p.textContent = dir[key];
        if (lastWord.endsWith('.txt')) {
            terminalContent.appendChild(p);
        } else {
            p.innerHTML = p.innerHTML.replace(lastWord, `<span style="color: var(--accent)">${lastWord}</span>`);
            terminalContent.appendChild(p);
        }
    }

    inputFocus();
}


function displayCAT(file) {
    const files = {
        website: `This small terminal emulator serves as a my personal portfolio, since I enjoy using linux on a daily basis I thought it would be cool to make it look this way, its not really complexe nor elaborate and I mostly used the basic building blocks of the WEB aka HTML, CSS & JavaScript.`,
        about: `My name is Yacine EL Mahdi, born and raised in Algiers, Algeria currently residing in Canada. 
        Mostly self learnt, I'am an IT engineer and a web developer, my first professional experience consisted on managing an IT project, basically taking care of the implementation and the deployment of a centralized IT security solution for Algeria's post office ATMs.
        I have a passion for video games, cinema & mangas.`,
    };

    if (!files[file]) {
        displayError(`cat ${file}: No such file or directory.`);
        return;
    }

    clearTerminal();
    const content = files[file];
    displayResult(content);

}


function displayCD(dir) {
    const directory = {
        projects: "https://github.com/Loksyy?tab=repositories",
        blog: "/blog/",
        cv: "../media/CV/cv.pdf",
        linkedin: "https://www.linkedin.com/"
    };

    if (!directory[dir]) {
        displayError(`cd ${dir}: No such file or directory.`);
        return;
    }

    window.open(directory[dir], '_blank', 'noopener,noreferrer');
}

function displayError(error) {
    clearTerminal();
    const message = `${error}

    Try typing "help" to see all available commands`;
    displayResult(message);
}

function displayResult(message) {
    message.split("\n").forEach(text => {
        const p = document.createElement("p");
        p.textContent = text;
        terminalContent.appendChild(p);
    });
}

function inputFocus() {
    const input = document.getElementById("typing");
    input.focus();
}

const inputField = document.getElementById("typing");
terminalContent.addEventListener("click", function (event) {
    if (!window.getSelection()?.toString() && !event.target.closest('a, button, input')) inputField.focus();
});

function clearTerminal() {
    const terminalP = terminalContent.getElementsByTagName("p");
    for (let i = terminalP.length - 1; i >= 1; i--) {
        terminalP[i].remove();
    }
}

document.addEventListener("keydown", function (event) {
    if (event.ctrlKey && event.key === "l") {
        event.preventDefault();
        const typing = document.getElementById("typing");
        typing.value = "";
        clearTerminal();
    }
})

const typing = document.getElementById("typing");
const history = [];
let historyIndex = 0;
let pendingCommand = '';
typing.addEventListener("keydown", function (event) {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault();
        if (historyIndex === history.length) pendingCommand = typing.value;
        historyIndex = Math.max(0, Math.min(history.length, historyIndex + (event.key === 'ArrowUp' ? -1 : 1)));
        typing.value = history[historyIndex] ?? pendingCommand;
        typing.setSelectionRange(typing.value.length, typing.value.length);
        return;
    }
    if (event.key === "Enter") {
        event.preventDefault();
        const command = typing.value.trim().toLowerCase().replace(/\s+/g, ' ');
        typing.value = "";
        if (!command) return;
        history.push(command);
        historyIndex = history.length;
        pendingCommand = '';
        const parts = command.split(" ");
        switch (command.split(" ")[0]) {
            case "help":
                if (parts.length !== 1) {
                    displayError(`${command}: command not found.`);
                    break;
                }
                displayHelp();
                break;
            case "ls":
                if (parts.length !== 1) {
                    displayError(`${command}: command not found.`);
                    break;
                }
                displayLS();
                break;
            case "cat":
                if (parts.length !== 2) {
                    displayError(`${command}: command not found.`);
                    break;
                }
                const file = parts[1].replace(".txt", "");
                displayCAT(file);
                break;
            case "cd":
                if (parts.length !== 2) {
                    if (parts.length === 1) {
                        window.location.reload();
                    } else {
                        displayError('Usage: cd [directory]');
                    }
                    break;
                }
                const dir = parts[1];
                displayCD(dir);
                break;
            case "clear":
                clearTerminal();
                break;
            default:
                displayError(`${command}: command not found.`);
                break;
        }
    }
});
