/**
 * Fake Terminal System for ZERO OS
 * A realistic terminal simulation with various hacking-themed commands
 */

document.addEventListener('DOMContentLoaded', function() {
    // Terminal State
    const terminalState = {
        isOpen: false,
        history: [],
        historyIndex: -1,
        commandQueue: [],
        processingCommand: false,
        currentPath: '/home/zero',
        user: 'zero',
        hostname: 'kali',
        currentCommand: '',
        systemInfo: {
            name: 'ZERO OS v1.0',
            kernel: 'Linux 5.15.0-kali3-amd64',
            uptime: '3:24:12',
            shell: '/bin/bash'
        },
        toolsInstalled: [
            { name: 'nmap', version: '7.92', description: 'Network scanning utility' },
            { name: 'metasploit', version: '6.1.27', description: 'Penetration testing framework' },
            { name: 'wireshark', version: '3.6.2', description: 'Network protocol analyzer' },
            { name: 'burpsuite', version: '2022.3.9', description: 'Web vulnerability scanner' },
            { name: 'aircrack-ng', version: '1.6', description: 'Wireless network security assessment' },
            { name: 'sqlmap', version: '1.6.4', description: 'SQL injection automation' },
            { name: 'hydra', version: '9.3', description: 'Password cracking utility' },
            { name: 'john', version: '1.9.0', description: 'Password cracker' }
        ]
    };

    // Create Terminal Elements
    createTerminalElements();

    // Setup Event Listeners
    setupEventListeners();

    // Initialize Terminal
    function createTerminalElements() {
        // Terminal Trigger Button (for opening terminal)
        const terminalTrigger = document.createElement('div');
        terminalTrigger.className = 'terminal-trigger';
        terminalTrigger.innerHTML = '<i class="fas fa-terminal"></i>';
        terminalTrigger.title = 'Open Terminal';
        document.body.appendChild(terminalTrigger);
        
        // Terminal Container
        const fakeTerminal = document.createElement('div');
        fakeTerminal.className = 'fake-terminal';
        fakeTerminal.id = 'fake-terminal';
        fakeTerminal.innerHTML = `
            <div class="terminal-header">
                <div class="terminal-title">
                    <i class="fas fa-terminal"></i>
                    <h3 class="terminal-title-text">${terminalState.user}@${terminalState.hostname}: ${terminalState.currentPath}</h3>
                </div>
                <div class="terminal-controls">
                    <button class="terminal-control" id="terminal-clear" title="Clear Terminal">
                        <i class="fas fa-eraser"></i>
                    </button>
                    <button class="terminal-control" id="terminal-minimize" title="Minimize Terminal">
                        <i class="fas fa-minus"></i>
                    </button>
                    <button class="terminal-control close-terminal" id="terminal-close" title="Close Terminal">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            </div>
            <div class="terminal-body" id="terminal-body">
                <div class="ascii-logo">
███████╗███████╗██████╗  ██████╗      ██████╗ ███████╗
╚══███╔╝██╔════╝██╔══██╗██╔═══██╗    ██╔═══██╗██╔════╝
  ███╔╝ █████╗  ██████╔╝██║   ██║    ██║   ██║███████╗
 ███╔╝  ██╔══╝  ██╔══██╗██║   ██║    ██║   ██║╚════██║
███████╗███████╗██║  ██║╚██████╔╝    ╚██████╔╝███████║
╚══════╝╚══════╝╚═╝  ╚═╝ ╚═════╝      ╚═════╝ ╚══════╝
                                                      
</div>
                <div class="terminal-output">Welcome to ${terminalState.systemInfo.name}</div>
                <div class="terminal-output">${getCurrentTimeString()} - Type 'help' to see available commands.</div>
            </div>
            <div class="terminal-input-line">
                <span class="terminal-prompt">${terminalState.user}@${terminalState.hostname}:${terminalState.currentPath}$</span>
                <div class="terminal-input-wrapper">
                    <input type="text" class="terminal-input" id="terminal-input" autocomplete="off" spellcheck="false">
                    <div class="terminal-cursor"></div>
                </div>
            </div>
        `;
        document.body.appendChild(fakeTerminal);
    }

    function setupEventListeners() {
        // Terminal trigger (open button)
        const terminalTrigger = document.querySelector('.terminal-trigger');
        terminalTrigger.addEventListener('click', toggleTerminal);
        
        // Terminal input
        const terminalInput = document.getElementById('terminal-input');
        terminalInput.addEventListener('keydown', handleTerminalInput);
        
        // Terminal controls
        document.getElementById('terminal-clear').addEventListener('click', clearTerminal);
        document.getElementById('terminal-minimize').addEventListener('click', toggleTerminal);
        document.getElementById('terminal-close').addEventListener('click', toggleTerminal);
        
        // Focus input when clicking anywhere in terminal
        document.getElementById('terminal-body').addEventListener('click', function() {
            terminalInput.focus();
        });
        
        // Handle Escape key to close terminal
        document.addEventListener('keydown', function(e) {
            if (e.key === 'Escape' && terminalState.isOpen) {
                toggleTerminal();
            }
        });
    }

    function toggleTerminal() {
        const terminal = document.getElementById('fake-terminal');
        const terminalInput = document.getElementById('terminal-input');
        
        terminal.classList.toggle('open');
        terminalState.isOpen = terminal.classList.contains('open');
        
        if (terminalState.isOpen) {
            setTimeout(() => {
                terminalInput.focus();
            }, 300);
        }
    }

    function handleTerminalInput(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            
            const input = e.target.value.trim();
            if (input) {
                processCommand(input);
                terminalState.history.push(input);
                terminalState.historyIndex = terminalState.history.length;
                e.target.value = '';
            }
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            navigateHistory(-1);
        } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            navigateHistory(1);
        } else if (e.key === 'Tab') {
            e.preventDefault();
            autoCompleteCommand(e.target.value);
        }
    }

    function navigateHistory(direction) {
        const terminalInput = document.getElementById('terminal-input');
        
        if (direction < 0) { // Up arrow
            if (terminalState.historyIndex > 0) {
                terminalState.historyIndex--;
                terminalInput.value = terminalState.history[terminalState.historyIndex];
            }
        } else { // Down arrow
            if (terminalState.historyIndex < terminalState.history.length - 1) {
                terminalState.historyIndex++;
                terminalInput.value = terminalState.history[terminalState.historyIndex];
            } else {
                terminalState.historyIndex = terminalState.history.length;
                terminalInput.value = '';
            }
        }
        
        // Move cursor to end of input
        setTimeout(() => {
            terminalInput.selectionStart = terminalInput.selectionEnd = terminalInput.value.length;
        }, 0);
    }

    function autoCompleteCommand(text) {
        // List of available commands for autocomplete
        const commands = [
            'help', 'clear', 'ls', 'cd', 'pwd', 'echo', 'whoami', 'date', 'uname', 
            'cat', 'tools', 'nmap', 'ping', 'ifconfig', 'ai', 'hack', 'exit', 'logout',
            'metasploit', 'scan', 'exploit', 'analyze', 'crack', 'decrypt'
        ];
        
        if (text) {
            const matches = commands.filter(cmd => cmd.startsWith(text));
            if (matches.length === 1) {
                // Exact match
                document.getElementById('terminal-input').value = matches[0];
            } else if (matches.length > 1) {
                // Multiple matches - show options
                addOutput('Available commands:');
                addOutput(matches.join('  '));
            }
        }
    }

    function processCommand(input) {
        // Display the command
        addOutput(`<span class="terminal-prompt">${terminalState.user}@${terminalState.hostname}:${terminalState.currentPath}$</span> <span class="terminal-command">${input}</span>`, false);
        
        // Split command and arguments
        const args = input.split(' ');
        const command = args[0].toLowerCase();
        
        // Process commands
        switch (command) {
            case 'help':
                showHelp();
                break;
            case 'clear':
                clearTerminal();
                break;
            case 'ls':
                listDirectory(args[1]);
                break;
            case 'cd':
                changeDirectory(args[1] || '~');
                break;
            case 'pwd':
                printWorkingDirectory();
                break;
            case 'echo':
                echoText(args.slice(1).join(' '));
                break;
            case 'whoami':
                addOutput(terminalState.user);
                break;
            case 'date':
                addOutput(new Date().toString());
                break;
            case 'uname':
                showSystemInfo(args.includes('-a'));
                break;
            case 'cat':
                if (args.length > 1) {
                    catFile(args[1]);
                } else {
                    addOutput('<span class="output-error">Error: Missing filename</span>');
                }
                break;
            case 'tools':
                listTools();
                break;
            case 'nmap':
                simulateNmap(args.slice(1).join(' '));
                break;
            case 'ping':
                simulatePing(args[1]);
                break;
            case 'ifconfig':
                showNetworkInfo();
                break;
            case 'ai':
                simulateAI(args.slice(1).join(' '));
                break;
            case 'hack':
                simulateHack(args.slice(1).join(' '));
                break;
            case 'exit':
            case 'logout':
                addOutput('Closing terminal session...');
                setTimeout(toggleTerminal, 1000);
                break;
            default:
                addOutput(`<span class="output-error">${command}: command not found</span>`);
                if (Math.random() < 0.3) {
                    suggestCommand(command);
                }
                break;
        }
        
        // Scroll to bottom
        const terminalBody = document.getElementById('terminal-body');
        terminalBody.scrollTop = terminalBody.scrollHeight;
    }

    function addOutput(text, appendDiv = true) {
        const terminalBody = document.getElementById('terminal-body');
        
        if (appendDiv) {
            const outputDiv = document.createElement('div');
            outputDiv.className = 'terminal-output';
            outputDiv.innerHTML = text;
            terminalBody.appendChild(outputDiv);
        } else {
            // Insert HTML directly for complex formatting
            terminalBody.innerHTML += text;
        }
        
        terminalBody.scrollTop = terminalBody.scrollHeight;
    }

    function clearTerminal() {
        const terminalBody = document.getElementById('terminal-body');
        terminalBody.innerHTML = '';
        updatePrompt();
    }

    function showHelp() {
        const helpText = `
<div class="ascii-art">
  _____                      _         _      _____                                          _     
 / ____|                    | |       | |    / ____|                                        | |    
| |     ___  _ __ ___  _ __ | | ___  _| |_  | |     ___  _ __ ___  _ __ ___   __ _ _ __   __| |___ 
| |    / _ \\| '_ \` _ \\| '_ \\| |/ _ \\|_   _| | |    / _ \\| '_ \` _ \\| '_ \` _ \\ / _\` | '_ \\ / _\` / __|
| |___| (_) | | | | | | |_) | |  __/  |_|   | |___| (_) | | | | | | | | | | | (_| | | | | (_| \\__ \\
 \\_____\\___/|_| |_| |_| .__/|_|\\\___|         \\_____\\___/|_| |_| |_|_| |_| |_|\\__,_|_| |_|\\__,_|___/
                      | |                                                                          
                      |_|                                                                          
</div>

<div class="terminal-help-grid">
    <div class="terminal-help-command">help</div>
    <div class="terminal-help-description">Show this help message</div>
    
    <div class="terminal-help-command">clear</div>
    <div class="terminal-help-description">Clear the terminal screen</div>
    
    <div class="terminal-help-command">ls [dir]</div>
    <div class="terminal-help-description">List directory contents</div>
    
    <div class="terminal-help-command">cd [dir]</div>
    <div class="terminal-help-description">Change directory</div>
    
    <div class="terminal-help-command">pwd</div>
    <div class="terminal-help-description">Print working directory</div>
    
    <div class="terminal-help-command">echo [text]</div>
    <div class="terminal-help-description">Display a line of text</div>
    
    <div class="terminal-help-command">whoami</div>
    <div class="terminal-help-description">Print current user</div>
    
    <div class="terminal-help-command">date</div>
    <div class="terminal-help-description">Display current date and time</div>
    
    <div class="terminal-help-command">uname [-a]</div>
    <div class="terminal-help-description">Display system information</div>
    
    <div class="terminal-help-command">cat [file]</div>
    <div class="terminal-help-description">Display file contents</div>
    
    <div class="terminal-help-command">tools</div>
    <div class="terminal-help-description">List available hacking tools</div>
    
    <div class="terminal-help-command">nmap [options] [target]</div>
    <div class="terminal-help-description">Simulate network scan</div>
    
    <div class="terminal-help-command">ping [host]</div>
    <div class="terminal-help-description">Ping a network host</div>
    
    <div class="terminal-help-command">ifconfig</div>
    <div class="terminal-help-description">Display network interfaces</div>
    
    <div class="terminal-help-command">ai [question]</div>
    <div class="terminal-help-description">Ask the AI assistant</div>
    
    <div class="terminal-help-command">hack [target]</div>
    <div class="terminal-help-description">Simulate hacking a target</div>
    
    <div class="terminal-help-command">exit, logout</div>
    <div class="terminal-help-description">Close the terminal</div>
</div>
`;
        addOutput(helpText);
    }

    function listDirectory(path = '.') {
        const directoryContents = {
            '.': ['Documents', 'Downloads', 'Pictures', 'tools', 'notes.txt', 'config.yml'],
            '..': ['zero', 'usr', 'etc', 'var', 'bin'],
            '~': ['Documents', 'Downloads', 'Pictures', 'tools', 'notes.txt', 'config.yml'],
            'documents': ['report.pdf', 'passwords.txt', 'research', 'targets.txt'],
            'downloads': ['exploit.py', 'scanner.zip', 'wordlist.txt'],
            'tools': ['nmap', 'metasploit', 'wireshark', 'burpsuite', 'sqlmap'],
            '/etc': ['passwd', 'shadow', 'hosts', 'config']
        };
        
        let targetPath = path || '.';
        targetPath = targetPath.toLowerCase().replace(/\/$/, '');
        
        if (directoryContents[targetPath]) {
            let output = '<div class="terminal-files">';
            
            directoryContents[targetPath].forEach(item => {
                if (item.indexOf('.') === -1 || item === '.' || item === '..') {
                    // Directory
                    output += `<span class="terminal-directory-item">${item}/</span>`;
                } else {
                    // File
                    output += `<span class="terminal-file">${item}</span>`;
                }
            });
            
            output += '</div>';
            addOutput(output);
        } else {
            addOutput(`<span class="output-error">ls: cannot access '${path}': No such file or directory</span>`);
        }
    }

    function changeDirectory(path) {
        // Simplified directory change simulation
        const validPaths = ['~', '.', '..', 'documents', 'downloads', 'tools', '/home/zero', '/etc', '/var', '/usr/bin'];
        
        if (validPaths.includes(path.toLowerCase())) {
            if (path === '~' || path === '/home/zero') {
                terminalState.currentPath = '/home/zero';
            } else if (path === '..') {
                if (terminalState.currentPath !== '/') {
                    const parts = terminalState.currentPath.split('/');
                    parts.pop();
                    terminalState.currentPath = parts.join('/') || '/';
                }
            } else if (path === '.') {
                // Do nothing, stay in current path
            } else if (path.startsWith('/')) {
                terminalState.currentPath = path;
            } else {
                terminalState.currentPath = `/home/zero/${path}`;
            }
            updatePrompt();
        } else {
            addOutput(`<span class="output-error">cd: no such directory: ${path}</span>`);
        }
    }

    function printWorkingDirectory() {
        addOutput(terminalState.currentPath);
    }

    function echoText(text) {
        if (text) {
            addOutput(text);
        } else {
            addOutput('');
        }
    }

    function showSystemInfo(detailed) {
        if (detailed) {
            addOutput(`${terminalState.systemInfo.name} ${terminalState.systemInfo.kernel}`);
            addOutput(`Hostname: ${terminalState.hostname}`);
            addOutput(`User: ${terminalState.user}`);
            addOutput(`Uptime: ${terminalState.systemInfo.uptime}`);
            addOutput(`Shell: ${terminalState.systemInfo.shell}`);
        } else {
            addOutput(`${terminalState.systemInfo.name}`);
        }
    }

    function catFile(fileName) {
        const fileContents = {
            'notes.txt': 'Important targets:\n- 192.168.1.1 (Gateway)\n- 192.168.1.100 (Server)\n- 192.168.1.254 (Admin Workstation)',
            'config.yml': 'settings:\n  darkmode: true\n  language: en\n  proxy: 127.0.0.1:8080',
            'passwords.txt': '# WARNING: This file should be encrypted\n# Sample password list - DO NOT USE FOR REAL ATTACKS\nuser:password123\nadmin:admin123\nroot:toor',
            'targets.txt': 'Target 1: 192.168.1.100\nOpen ports: 22, 80, 443\nOS: Ubuntu 20.04\nVulnerabilities: CVE-2021-1234, CVE-2022-5678',
            'exploit.py': '#!/usr/bin/env python3\n\n# This is a simulated exploit\n# For educational purposes only\n\nimport sys\n\ndef exploit(target):\n    print(f"Exploiting {target}...")\n    print("This is a simulation.")\n\nif __name__ == "__main__":\n    if len(sys.argv) < 2:\n        print("Usage: exploit.py <target>")\n        sys.exit(1)\n    exploit(sys.argv[1])'
        };
        
        if (fileContents[fileName.toLowerCase()]) {
            addOutput(`<pre>${fileContents[fileName.toLowerCase()]}</pre>`);
        } else {
            addOutput(`<span class="output-error">cat: ${fileName}: No such file or directory</span>`);
        }
    }

    function listTools() {
        addOutput('<span class="output-info">Available Hacking Tools:</span>');
        
        let output = '<table class="output-table">';
        output += '<tr><th>Tool</th><th>Version</th><th>Description</th></tr>';
        
        terminalState.toolsInstalled.forEach(tool => {
            output += `<tr><td>${tool.name}</td><td>${tool.version}</td><td>${tool.description}</td></tr>`;
        });
        
        output += '</table>';
        addOutput(output);
    }

    function simulateNmap(target) {
        if (!target) {
            addOutput('<span class="output-error">Error: No target specified</span>');
            addOutput('Usage: nmap [options] <target>');
            return;
        }
        
        addOutput(`<span class="output-info">Starting Nmap scan against ${target}</span>`);
        
        // Show scanning progress
        addOutput('<span class="output-spinner"></span> Scanning in progress...');
        
        // Simulate scan delay
        setTimeout(() => {
            const scanOutput = `
Nmap scan report for ${target}
Host is up (0.045s latency).
Not shown: 995 filtered ports
PORT     STATE SERVICE       VERSION
22/tcp   open  ssh           OpenSSH 8.2p1
80/tcp   open  http          Apache httpd 2.4.41
443/tcp  open  https         Apache httpd 2.4.41
3389/tcp open  ms-wbt-server Microsoft Terminal Services
8080/tcp open  http-proxy    Squid http proxy 4.10

Service detection performed. Please report any incorrect results at https://nmap.org/submit/ .
Nmap done: 1 IP address (1 host up) scanned in 14.22 seconds
`;
            addOutput(scanOutput);
        }, 3000);
    }

    function simulatePing(host) {
        if (!host) {
            addOutput('<span class="output-error">Error: No host specified</span>');
            addOutput('Usage: ping <host>');
            return;
        }
        
        addOutput(`PING ${host} (127.0.0.1) 56(84) bytes of data.`);
        
        // Simulate ping responses
        let pingCount = 0;
        const pingInterval = setInterval(() => {
            if (pingCount < 4) {
                const time = (Math.random() * 50 + 20).toFixed(3);
                addOutput(`64 bytes from ${host} (127.0.0.1): icmp_seq=${pingCount + 1} ttl=64 time=${time} ms`);
                pingCount++;
            } else {
                clearInterval(pingInterval);
                addOutput(`\n--- ${host} ping statistics ---`);
                addOutput('4 packets transmitted, 4 received, 0% packet loss, time 3005ms');
                addOutput('rtt min/avg/max/mdev = 20.123/35.678/48.456/10.324 ms');
            }
        }, 800);
    }

    function showNetworkInfo() {
        const output = `
eth0: flags=4163<UP,BROADCAST,RUNNING,MULTICAST>  mtu 1500
        inet 192.168.1.5  netmask 255.255.255.0  broadcast 192.168.1.255
        inet6 fe80::215:5dff:fe36:995  prefixlen 64  scopeid 0x20<link>
        ether 00:15:5d:36:09:95  txqueuelen 1000  (Ethernet)
        RX packets 13472  bytes 18335412 (17.4 MiB)
        RX errors 0  dropped 0  overruns 0  frame 0
        TX packets 7707  bytes 1221177 (1.1 MiB)
        TX errors 0  dropped 0 overruns 0  carrier 0  collisions 0

lo: flags=73<UP,LOOPBACK,RUNNING>  mtu 65536
        inet 127.0.0.1  netmask 255.0.0.0
        inet6 ::1  prefixlen 128  scopeid 0x10<host>
        loop  txqueuelen 1000  (Local Loopback)
        RX packets 27027  bytes 193501165 (184.5 MiB)
        RX errors 0  dropped 0  overruns 0  frame 0
        TX packets 27027  bytes 193501165 (184.5 MiB)
        TX errors 0  dropped 0 overruns 0  carrier 0  collisions 0
`;
        addOutput(output);
    }

    function simulateAI(query) {
        if (!query) {
            addOutput('<span class="output-info">AI Assistant: How can I help you? Please ask a question after the AI command.</span>');
            return;
        }
        
        // Show thinking animation
        addOutput('<span class="output-info">AI Assistant is thinking...</span>');
        
        // Simulate AI responses with predefined answers for common queries
        setTimeout(() => {
            let response;
            const lowercaseQuery = query.toLowerCase();
            
            if (lowercaseQuery.includes('hack') || lowercaseQuery.includes('exploit')) {
                response = "I can provide information about cybersecurity concepts and tools for educational purposes. Remember that unauthorized hacking is illegal. I recommend exploring penetration testing in controlled, legal environments like virtual labs.";
            } else if (lowercaseQuery.includes('password') || lowercaseQuery.includes('crack')) {
                response = "Password security is critical. For educational purposes, tools like John the Ripper or Hashcat can demonstrate password vulnerabilities. Always use strong, unique passwords and enable two-factor authentication when possible.";
            } else if (lowercaseQuery.includes('network') || lowercaseQuery.includes('wifi')) {
                response = "Network security involves protecting infrastructure from unauthorized access. Properly configured firewalls, updated firmware, strong encryption (WPA3), and regular security audits are essential practices for maintaining network security.";
            } else if (lowercaseQuery.includes('tool') || lowercaseQuery.includes('recommend')) {
                response = "For cybersecurity learning, I recommend Kali Linux as an operating system with built-in security tools. Nmap for network discovery, Wireshark for packet analysis, Metasploit for vulnerability testing, and Burp Suite for web application security are excellent starting tools.";
            } else if (lowercaseQuery.includes('learn') || lowercaseQuery.includes('start')) {
                response = "To start learning cybersecurity: 1) Master computer networking fundamentals, 2) Learn a programming language like Python, 3) Understand operating systems (especially Linux), 4) Set up a home lab with virtual machines, 5) Take online courses from platforms like TryHackMe or HackTheBox, and 6) Practice ethical hacking in controlled environments.";
            } else {
                response = "I'm a simulated AI assistant in this terminal environment. My knowledge is limited to cybersecurity topics. For more comprehensive assistance, check out the main ZERO website resources or visit security-focused platforms like OWASP, HackTheBox, or TryHackMe.";
            }
            
            // Remove the thinking message
            const thinkingMessage = document.querySelector('.terminal-output:last-child');
            if (thinkingMessage && thinkingMessage.innerHTML.includes('thinking')) {
                thinkingMessage.remove();
            }
            
            // Add the AI response
            addOutput(`<span class="output-info">AI Assistant:</span> ${response}`);
        }, 2000);
    }

    function simulateHack(target) {
        if (!target) {
            addOutput('<span class="output-error">Error: No target specified</span>');
            addOutput('Usage: hack <target>');
            return;
        }
        
        addOutput(`<span class="output-warning">DISCLAIMER: This is a simulation for educational purposes only. Unauthorized hacking is illegal.</span>`);
        addOutput(`<span class="output-info">Initializing hack simulation against: ${target}</span>`);
        
        // Create progress bar
        const progressBarContainer = document.createElement('div');
        progressBarContainer.className = 'progress-bar-container';
        const progressBar = document.createElement('div');
        progressBar.className = 'progress-bar';
        progressBarContainer.appendChild(progressBar);
        
        const terminalBody = document.getElementById('terminal-body');
        terminalBody.appendChild(progressBarContainer);
        
        // Define hack stages
        const hackStages = [
            { message: "Performing reconnaissance...", duration: 1500 },
            { message: "Scanning for open ports...", duration: 2000 },
            { message: "Identifying services and versions...", duration: 1800 },
            { message: "Searching for vulnerabilities...", duration: 2500 },
            { message: "Attempting exploitation...", duration: 3000 },
            { message: "Establishing foothold...", duration: 2000 },
            { message: "Privilege escalation...", duration: 2500 },
            { message: "Covering tracks...", duration: 1500 }
        ];
        
        let currentStage = 0;
        let totalDuration = hackStages.reduce((total, stage) => total + stage.duration, 0);
        let elapsedTime = 0;
        
        // Process each stage
        function processStage() {
            if (currentStage < hackStages.length) {
                const stage = hackStages[currentStage];
                addOutput(`<span class="output-spinner"></span> ${stage.message}`);
                
                // Update progress bar
                setTimeout(() => {
                    elapsedTime += stage.duration;
                    const progress = (elapsedTime / totalDuration) * 100;
                    progressBar.style.width = `${progress}%`;
                    
                    currentStage++;
                    processStage();
                }, stage.duration);
            } else {
                // Hack completed
                setTimeout(() => {
                    addOutput(`<span class="output-success">Hack simulation completed on ${target}</span>`);
                    addOutput("This was an educational demonstration only.");
                    
                    // Remove progress bar after completion
                    setTimeout(() => {
                        progressBarContainer.remove();
                    }, 2000);
                }, 1000);
            }
        }
        
        // Start the hack simulation
        processStage();
    }

    function suggestCommand(command) {
        const suggestions = {
            'hlep': 'help',
            'dir': 'ls',
            'ipconfig': 'ifconfig',
            'cls': 'clear',
            'sl': 'ls',
            'lear': 'clear',
            'list': 'ls',
            'toools': 'tools',
            'quit': 'exit',
            'nano': 'cat',
            'vi': 'cat',
            'python': 'echo "Python is not installed. Use ai command for assistance."',
            'bash': 'echo "You are already in a bash shell."'
        };
        
        if (suggestions[command]) {
            addOutput(`<span class="command-suggestion">Command not found. Did you mean: ${suggestions[command]} ?</span>`);
        }
    }

    function updatePrompt() {
        const promptElements = document.querySelectorAll('.terminal-prompt');
        const lastPrompt = promptElements[promptElements.length - 1];
        
        if (lastPrompt) {
            lastPrompt.textContent = `${terminalState.user}@${terminalState.hostname}:${terminalState.currentPath}$`;
        }
        
        // Update title as well
        const title = document.querySelector('.terminal-title-text');
        if (title) {
            title.textContent = `${terminalState.user}@${terminalState.hostname}: ${terminalState.currentPath}`;
        }
    }

    function getCurrentTimeString() {
        const now = new Date();
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        const seconds = String(now.getSeconds()).padStart(2, '0');
        return `[${hours}:${minutes}:${seconds}]`;
    }
}); 