import { VoiceState } from "discord.js";
import { handleVoiceStateUpdate } from "../modules/voice/index.js";

export default {
  name: "voiceStateUpdate",
  async execute(oldState: VoiceState, newState: VoiceState): Promise<void> {
    await handleVoiceStateUpdate(newState.client, oldState, newState);
  },
};
