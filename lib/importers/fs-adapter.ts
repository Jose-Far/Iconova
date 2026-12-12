import fs from "node:fs";
import path from "node:path";
import type { AdapterFileSystem } from "@/lib/importers/types";

export class NodeAdapterFileSystem implements AdapterFileSystem {
  exists(filePath: string): boolean {
    return fs.existsSync(filePath);
  }

  readText(filePath: string): string {
    return fs.readFileSync(filePath, "utf8");
  }

  readBuffer(filePath: string): Buffer {
    return fs.readFileSync(filePath);
  }

  listFiles(dirPath: string): string[] {
    if (!fs.existsSync(dirPath)) return [];
    const results: string[] = [];
    const walk = (current: string) => {
      for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
        const full = path.join(current, entry.name);
        if (entry.isDirectory()) {
          if (entry.name === ".git" || entry.name === "node_modules") continue;
          walk(full);
        } else {
          results.push(full);
        }
      }
    };
    walk(dirPath);
    return results.sort();
  }
}

export class InMemoryAdapterFileSystem implements AdapterFileSystem {
  private readonly files = new Map<string, Buffer>();

  constructor(initialFiles: Record<string, string | Buffer> = {}) {
    for (const [key, value] of Object.entries(initialFiles)) {
      this.setFile(key, value);
    }
  }

  private norm(p: string): string {
    return p.replace(/\\/g, "/").replace(/^\/+/, "");
  }

  setFile(filePath: string, content: string | Buffer) {
    this.files.set(
      this.norm(filePath),
      typeof content === "string" ? Buffer.from(content, "utf8") : content,
    );
  }

  exists(filePath: string): boolean {
    return this.files.has(this.norm(filePath));
  }

  readText(filePath: string): string {
    const buf = this.files.get(this.norm(filePath));
    if (!buf) throw new Error(`File not found: ${filePath}`);
    return buf.toString("utf8");
  }

  readBuffer(filePath: string): Buffer {
    const buf = this.files.get(this.norm(filePath));
    if (!buf) throw new Error(`File not found: ${filePath}`);
    return Buffer.from(buf);
  }

  listFiles(dirPath: string): string[] {
    const prefix = this.norm(dirPath).replace(/\/+$/, "");
    return Array.from(this.files.keys())
      .filter((k) => (prefix ? k.startsWith(`${prefix}/`) || k === prefix : true))
      .sort();
  }
}
