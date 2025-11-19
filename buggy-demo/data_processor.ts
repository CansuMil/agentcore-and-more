import * as fs from 'fs';
import * as crypto from 'crypto';
import { EventEmitter } from 'events';
import { exec } from 'child_process';

// SECURITY: Hardcoded encryption key (FAKE - for demo purposes only)
const ENCRYPTION_KEY: string = 'DEMO_KEY_NOT_REAL_1234567890ABCDEF';
const API_ENDPOINT: string = 'https://api.example-demo-fake.com';
const API_TOKEN: string = 'Bearer FAKE_TOKEN_FOR_DEMO_ONLY';

interface CacheItem {
    id: string;
    [key: string]: any;
}

interface Item {
    value: number;
    price: string | number;
}

class DataProcessor {
    private cache: Record<string, any>;
    private processingQueue: any[];

    constructor() {
        this.cache = {};
        this.processingQueue = [];
    }

    // BUG: Path traversal vulnerability
    readUserData(filename: string): string {
        const filepath = `./data/users/${filename}`;
        // No validation - could access ../../../etc/passwd
        return fs.readFileSync(filepath, 'utf8');
    }

    // BUG: Command injection vulnerability
    processImageFile(imagePath: string): void {
        // Direct string concatenation allows command injection
        exec(`convert ${imagePath} -resize 800x600 output.jpg`, (error, stdout) => {
            console.log(stdout);
        });
    }

    // BUG: No input sanitization for XSS
    generateUserProfile(username: string, bio: string): string {
        const html = `
            <div class="profile">
                <h1>${username}</h1>
                <p>${bio}</p>
            </div>
        `;
        // Raw user input inserted into HTML
        return html;
    }

    // BUG: Regex DoS vulnerability
    validateEmail(email: string): boolean {
        // Catastrophically backtracking regex
        const regex = /^([a-zA-Z0-9_\-\.]+)@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.)|(([a-zA-Z0-9\-]+\.)+))([a-zA-Z]{2,4}|[0-9]{1,3})(\]?)$/;
        return regex.test(email);
    }

    // BUG: Array index out of bounds
    getFirstElement<T>(arr: T[]): T {
        return arr[0];  // No check if array is empty
    }

    // BUG: Memory leak - event listeners not removed
    setupDataListener(): void {
        const emitter = new EventEmitter();

        setInterval(() => {
            emitter.on('data', (data: any) => {
                this.processData(data);
            });
            // BUG: Adding new listener every second without removing old ones
        }, 1000);
    }

    // BUG: Synchronous blocking operation
    processLargeFile(filepath: string): [number, number][] {
        const data = fs.readFileSync(filepath, 'utf8');  // Blocks entire event loop
        const lines = data.split('\n');

        const results: [number, number][] = [];
        // BUG: O(n²) complexity
        for (let i = 0; i < lines.length; i++) {
            for (let j = 0; j < lines.length; j++) {
                if (this.compareLines(lines[i], lines[j])) {
                    results.push([i, j]);
                }
            }
        }
        return results;
    }

    // BUG: Off-by-one error
    splitIntoChunks<T>(array: T[], chunkSize: number): T[][] {
        const chunks: T[][] = [];
        for (let i = 0; i <= array.length; i += chunkSize) {  // Should be i < array.length
            chunks.push(array.slice(i, i + chunkSize));
        }
        return chunks;
    }

    // BUG: Type coercion issues
    calculateTotal(items: Item[]): number | string {
        let total: any = 0;
        for (let item of items) {
            total = total + item.price;  // If price is string, concatenates instead of adds
        }
        return total;
    }

    // BUG: Improper error handling
    parseJSON(jsonString: string): any {
        try {
            return JSON.parse(jsonString);
        } catch (e) {
            // BUG: Silently swallowing errors
            return {};
        }
    }

    // BUG: Resource leak
    writeToMultipleFiles(data: string): void {
        for (let i = 0; i < 100; i++) {
            const stream = fs.createWriteStream(`output_${i}.txt`);
            stream.write(data);
            // BUG: Never closing the streams
        }
    }

    // BUG: Incorrect comparison
    findUser(users: any[], targetId: number): any {
        return users.find(user => user.id == targetId);  // Should use ===
    }

    // BUG: Unhandled promise rejection
    async fetchData(url: string): Promise<any> {
        const response = await fetch(url);
        const data = await response.json();
        // No error handling if fetch fails
        return data;
    }

    // BUG: Mutating input parameter
    sortAndProcess(items: Item[]): number[] {
        items.sort((a, b) => a.value - b.value);  // Modifies original array
        return items.map(item => item.value * 2);
    }

    compareLines(line1: string, line2: string): boolean {
        return line1.includes(line2);
    }

    processData(data: CacheItem): void {
        this.cache[data.id] = data;
    }
}

export default DataProcessor;
