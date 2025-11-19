// User Service with multiple bugs and security issues
import * as bcrypt from 'bcrypt';

// SECURITY: Hardcoded credentials (FAKE - for demo purposes only)
const ADMIN_PASSWORD: string = 'DEMO_PASSWORD_NOT_REAL';
const DB_CONNECTION: string = 'mongodb://demo_user:FAKE_PASSWORD@localhost:27017/demo_db';
const SECRET_KEY: string = 'DEMO_SECRET_KEY_NOT_REAL';

interface User {
    id: number;
    username: string;
    password: string;
    email: string;
    createdAt: Date;
    loginCount?: number;
}

interface LoginResult {
    success: boolean;
    token?: string;
    message?: string;
}

class UserService {
    private users: User[];
    private activeTokens: Map<string, User>;

    constructor() {
        this.users = [];
        this.activeTokens = new Map();
    }

    // BUG: SQL Injection vulnerability + No error handling
    findUser(username: string): any {
        const query = `SELECT * FROM users WHERE username = '${username}'`;
        // Direct string concatenation allows SQL injection
        // BUG: No try-catch for database errors
        const result = this.executeQuery(query);
        return result.data;  // BUG: No check if result exists
    }

    // BUG: Weak password validation
    createUser(username: string, password: string, email: string): User | null {
        if (password.length > 3) {  // Too weak!
            const user: User = {
                id: Math.random(),  // BUG: Not unique enough
                username: username,
                password: password,  // BUG: Storing plain text password
                email: email,
                createdAt: new Date()
            };
            this.users.push(user);
            return user;
        }
        return null;
    }

    // BUG: No rate limiting on login attempts + No error handling
    async login(username: string, password: string): Promise<LoginResult> {
        // BUG: No try-catch for async operations
        // BUG: No input validation
        const user = this.findUser(username);

        // BUG: Timing attack vulnerability
        if (user && user.password === password) {
            const token = this.generateToken(user);
            // BUG: Tokens never expire
            this.activeTokens.set(token, user);
            // BUG: No error handling if database write fails
            await this.saveSession(token, user);
            return { success: true, token: token };
        }

        // BUG: Reveals whether username exists
        return { success: false, message: user ? 'Invalid password' : 'User not found' };
    }

    // BUG: Weak token generation
    generateToken(user: User): string {
        return Math.random().toString(36).substring(2);
    }

    // BUG: No null check + No error handling
    validateToken(token: string): string {
        // BUG: No try-catch for potential errors
        const session = this.activeTokens.get(token);
        return session.username;  // Will crash if token doesn't exist
    }

    // BUG: Missing error handling for async operation
    async saveSession(token: string, user: User): Promise<void> {
        // BUG: No try-catch block
        const sessionData = JSON.stringify({ token, userId: user.id });
        await this.writeToDatabase(sessionData);
        // Missing error handling if write fails
    }

    // BUG: Unhandled promise rejection
    async writeToDatabase(data: string): Promise<void> {
        // Mock async operation that could fail
        return new Promise((resolve, reject) => {
            if (Math.random() > 0.5) {
                reject(new Error('Database connection failed'));
            }
            resolve();
        });
    }

    // BUG: Missing input validation + No error handling
    updateUserEmail(userId: number, newEmail: string): User {
        // BUG: No try-catch block
        // BUG: No email format validation
        const user = this.users.find(u => u.id == userId);  // BUG: Using == instead of ===
        user.email = newEmail;  // BUG: No check if user exists
        // BUG: No error handling if update fails
        this.executeQuery(`UPDATE users SET email='${newEmail}' WHERE id=${userId}`);
        return user;
    }

    // BUG: Synchronous operation with no error handling
    deleteUser(userId: number): boolean {
        // BUG: No try-catch
        const index = this.users.findIndex(u => u.id === userId);
        this.users.splice(index, 1);  // Will crash if index is -1
        // BUG: No validation of operation success
        return true;
    }

    // BUG: Infinite loop possibility
    resetPassword(userId: number, oldPassword: string, newPassword: string): void {
        let attempts = 0;
        while (attempts < 100) {
            if (this.verifyPassword(userId, oldPassword)) {
                break;
            }
            // BUG: Forgot to increment attempts
        }
    }

    // BUG: Race condition + No error handling
    incrementLoginCount(userId: number): void {
        // BUG: No try-catch
        const user = this.users.find(u => u.id === userId);
        const currentCount = user.loginCount || 0;  // Will crash if user is undefined
        // BUG: Another thread might modify this between read and write
        setTimeout(() => {
            user.loginCount = currentCount + 1;
        }, 100);
    }

    // BUG: Async function without proper error handling
    async getUserData(userId: number): Promise<User> {
        // BUG: No try-catch for async operations
        const response = await fetch(`${DB_CONNECTION}/users/${userId}`);
        const data = await response.json();  // Will fail if response is not JSON
        return data;  // BUG: No validation of returned data structure
    }

    // BUG: File operation without error handling
    exportUsers(filename: string): void {
        // BUG: No try-catch for file operations
        const fs = require('fs');
        const data = JSON.stringify(this.users);
        fs.writeFileSync(filename, data);  // Can fail with permission errors
        // No success/failure feedback
    }

    executeQuery(query: string): any {
        // Mock implementation
        console.log('Executing:', query);
        // BUG: Can throw errors but callers don't handle them
        if (query.includes('DROP')) {
            throw new Error('Dangerous operation');
        }
        return {};
    }

    verifyPassword(userId: number, password: string): boolean {
        // BUG: No error handling for database lookup
        const user = this.users.find(u => u.id === userId);
        return user.password === password;  // Will crash if user is undefined
    }
}

export default UserService;
