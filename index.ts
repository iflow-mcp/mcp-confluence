#!/usr/bin/env node
import { getTextContent } from "./src/utils";
import {
  GetPromptRequestSchema,
  ListPromptsRequestSchema,
  ListToolsRequestSchema,
  CallToolRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { ConfluencePagePrompt } from "./src/prompts/confluence-page";
import { BlogPostPrompt } from "./src/prompts/blog-post";

const server = new Server(
  {
    name: "confluence mcp",
    version: "0.1.0",
  },
  {
    capabilities: {
      resources: {},
      tools: {},
      prompts: {},
    },
  },
);

const _confluencePagePrompt = new ConfluencePagePrompt();
const _blogPostPrompt = new BlogPostPrompt();

// Handle list prompts
server.setRequestHandler(ListPromptsRequestSchema, () => {
  return {
    prompts: [_confluencePagePrompt.promptObject, _blogPostPrompt.promptObject],
  };
});

// Handle get prompt
server.setRequestHandler(GetPromptRequestSchema, async (request) => {
  switch (request.params.name) {
    case _confluencePagePrompt.promptObject.name:
      if (request.params.arguments) {
        const { pageId } = request.params.arguments;
        const response = await _confluencePagePrompt.handler(pageId);
        return response;
      }
    case _blogPostPrompt.promptObject.name:
      if (request.params.arguments) {
        const { blogId } = request.params.arguments;
        const response = await _blogPostPrompt.handler(blogId);
        return response;
      }
    default:
      throw new Error(`Unknown prompt name: ${request.params.name}`);
  }
});

// Handle list tools - convert prompts to tools
server.setRequestHandler(ListToolsRequestSchema, () => {
  const tools = [
    {
      name: _confluencePagePrompt.promptObject.name,
      description: _confluencePagePrompt.promptObject.description,
      inputSchema: {
        type: "object" as const,
        properties: _confluencePagePrompt.promptObject.arguments.reduce((acc, arg) => {
          acc[arg.name] = {
            type: "string",
            description: arg.description,
          };
          return acc;
        }, {} as Record<string, any>),
        required: _confluencePagePrompt.promptObject.arguments
          .filter(arg => arg.required)
          .map(arg => arg.name),
      },
    },
    {
      name: _blogPostPrompt.promptObject.name,
      description: _blogPostPrompt.promptObject.description,
      inputSchema: {
        type: "object" as const,
        properties: _blogPostPrompt.promptObject.arguments.reduce((acc, arg) => {
          acc[arg.name] = {
            type: "string",
            description: arg.description,
          };
          return acc;
        }, {} as Record<string, any>),
        required: _blogPostPrompt.promptObject.arguments
          .filter(arg => arg.required)
          .map(arg => arg.name),
      },
    },
  ];
  
  return { tools };
});

// Handle call tool - convert tool calls to prompt calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  
  switch (name) {
    case _confluencePagePrompt.promptObject.name:
      if (args && 'pageId' in args) {
        const response = await _confluencePagePrompt.handler(args.pageId);
        return {
          content: response.messages,
          isError: false,
        };
      }
      break;
    case _blogPostPrompt.promptObject.name:
      if (args && 'blogId' in args) {
        const response = await _blogPostPrompt.handler(args.blogId);
        return {
          content: response.messages,
          isError: false,
        };
      }
      break;
  }
  
  throw new Error(`Unknown tool name: ${name}`);
});

const run_server = async () => {
  const transport = new StdioServerTransport();
  await server.connect(transport);
};

run_server().catch((error) => {
  console.error(error);
  process.exit(1);
});
