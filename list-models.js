const { GoogleGenAI } = require("@google/genai");
require("dotenv/config");

async function listModels() {
  try {
    const ai = new GoogleGenAI({});
    const response = await ai.models.list();
    for await (const model of response) {
      console.log(model.name);
    }
  } catch (err) {
    console.error("Error:", err);
  }
}
listModels();
