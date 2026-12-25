import esbuild from "esbuild";
import { readFileSync } from "node:fs";
import process from "node:process";

const production = process.argv[2] === "production";
const context = await esbuild.context({
	entryPoints: ["src/main.ts"],
	bundle: true,
	external: ["obsidian"],
	format: "cjs",
	target: "es2021",
	charset: "utf8",
	logLevel: "info",
	sourcemap: production ? false : "inline",
	treeShaking: true,
	// The MIT licence asks for these notices in each copy.
	banner: { js: `/*!\nVaultscape\n${readFileSync("LICENSE", "utf8").trim()}\n\nIt contains "Hash without Sine", Copyright (c) 2014 David Hoskins, with the same MIT licence.\n*/` },
	outfile: "main.js",
});

if (production) {
	await context.rebuild();
	await context.dispose();
} else {
	await context.watch();
}
