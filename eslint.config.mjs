import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const RESERVED_DISPATCH_ROUTES = new Set([
  "signin-with-chatgpt",
  "signout-with-chatgpt",
  "callback",
]);

function normalizePath(filename) {
  return filename.replace(/\\/g, "/");
}

function getAppRouteSegments(filename) {
  const normalized = normalizePath(filename);
  const match = normalized.match(/(?:^|\/)app\/(.+)\/(?:page|route)\.(?:[cm]?[jt]sx?)$/);
  if (!match) return null;
  return match[1]
    .split("/")
    .filter((segment) => !/^\(.*\)$/.test(segment) && !/^\[.*\]$/.test(segment));
}

function isForceDynamicExport(node) {
  if (node.type !== "ExportNamedDeclaration" || !node.declaration) return false;
  if (node.declaration.type !== "VariableDeclaration") return false;
  return node.declaration.declarations.some((declarator) => {
    if (declarator.id?.type !== "Identifier" || declarator.id.name !== "dynamic") return false;
    const init = declarator.init?.type === "TSAsExpression" ? declarator.init.expression : declarator.init;
    return init?.type === "Literal" && init.value === "force-dynamic";
  });
}

const repoPlugin = {
  rules: {
    "require-force-dynamic-for-chatgpt-auth": {
      meta: {
        type: "problem",
        docs: {
          description: "Require `export const dynamic = \"force-dynamic\"` when App Router entries call ChatGPT auth helpers.",
        },
        schema: [],
      },
      create(context) {
        const normalized = normalizePath(context.filename);
        if (!/(?:^|\/)app\/(?:.*\/)?(?:page|route|layout)\.(?:[cm]?[jt]sx?)$/.test(normalized)) {
          return {};
        }

        const importedAuthFns = new Set();
        const namespaceImports = new Set();
        let authCallNode = null;
        let hasForceDynamic = false;

        return {
          ImportDeclaration(node) {
            const source = node.source?.value;
            if (typeof source !== "string" || !/(?:^|\/)chatgpt-auth(?:\.[cm]?[jt]sx?)?$/.test(source)) {
              return;
            }
            for (const specifier of node.specifiers) {
              if (
                specifier.type === "ImportSpecifier" &&
                (specifier.imported.name === "getChatGPTUser" || specifier.imported.name === "requireChatGPTUser")
              ) {
                importedAuthFns.add(specifier.local.name);
              } else if (specifier.type === "ImportNamespaceSpecifier") {
                namespaceImports.add(specifier.local.name);
              }
            }
          },
          ExportNamedDeclaration(node) {
            if (isForceDynamicExport(node)) {
              hasForceDynamic = true;
            }
          },
          CallExpression(node) {
            if (authCallNode) return;
            if (node.callee.type === "Identifier" && importedAuthFns.has(node.callee.name)) {
              authCallNode = node;
            } else if (
              node.callee.type === "MemberExpression" &&
              !node.callee.computed &&
              node.callee.object.type === "Identifier" &&
              namespaceImports.has(node.callee.object.name) &&
              node.callee.property.type === "Identifier" &&
              (node.callee.property.name === "getChatGPTUser" || node.callee.property.name === "requireChatGPTUser")
            ) {
              authCallNode = node;
            }
          },
          "Program:exit"() {
            if (authCallNode && !hasForceDynamic) {
              context.report({
                node: authCallNode,
                message: 'App Router modules calling ChatGPT auth helpers must export `const dynamic = "force-dynamic"`.',
              });
            }
          },
        };
      },
    },
    "no-reserved-dispatch-routes": {
      meta: {
        type: "problem",
        docs: {
          description: "Forbid App Router page/route files under Dispatch-owned ChatGPT auth paths.",
        },
        schema: [],
      },
      create(context) {
        const segments = getAppRouteSegments(context.filename);
        if (!segments || segments.length === 0 || !RESERVED_DISPATCH_ROUTES.has(segments[0])) {
          return {};
        }
        return {
          Program(node) {
            context.report({
              node,
              message: `Route "/${segments[0]}" is reserved by Dispatch ChatGPT auth and must not be implemented in app/.`,
            });
          },
        };
      },
    },
  },
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    plugins: { repo: repoPlugin },
    rules: {
      "repo/require-force-dynamic-for-chatgpt-auth": "error",
      "repo/no-reserved-dispatch-routes": "error",
    },
  },
  {
    files: ["app/components/OrganArt.tsx"],
    rules: {
      // Static-export anatomy plates serve local pre-sized .webp artwork directly.
      "@next/next/no-img-element": "off",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "dist/**",
    ".vinext/**",
    ".wrangler/**",
    "next-env.d.ts",
    "work/**",
    ".playwright-mcp/**",
    // Generated third-party WebAssembly loaders are distributed verbatim.
    "public/basis/**",
    "public/draco/**",
  ]),
]);

export default eslintConfig;
