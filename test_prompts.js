const { Client } = require('@modelcontextprotocol/sdk/client/index.js');
const { StdioClientTransport } = require('@modelcontextprotocol/sdk/client/stdio.js');

async function testPrompts() {
  try {
    // Create transport and client
    const transport = new StdioClientTransport({
      command: 'node',
      args: ['/Users/hanyepeng/Desktop/Code库/auto-L1-2/auto-mcp-upload/data/mcp-confluence/dist/index.js']
    });
    
    const client = new Client({
      name: "test-client",
      version: "1.0.0"
    }, {});
    
    await client.connect(transport);
    
    // Test list_prompts
    console.log("Testing list_prompts...");
    const prompts = await client.request("prompts/list", {});
    console.log("Prompts:", prompts);
    
    // Disconnect
    await client.close();
    console.log("Test completed successfully!");
  } catch (error) {
    console.error("Test failed:", error);
  }
}

testPrompts();