# Penguin Radio. Paste into one Agentverse hosted editor per role.
# Generated from handlers.py and chat.tpl. Enter DEMO to test.

@CORE@

from datetime import datetime, timezone
from uuid import uuid4
from uagents import Agent, Context, Model, Protocol
from uagents_core.contrib.protocols.chat import (
    ChatAcknowledgement, ChatMessage, EndSessionContent, TextContent, chat_protocol_spec
)

ROLE = '@ROLE@'
agent = Agent()
channel = Protocol(spec=chat_protocol_spec)


# The game needs a single response. Chat clients also need an acknowledgement.
class RadioRequest(Model):
    run_id: str
    command: str


class RadioResponse(Model):
    run_id: str
    role: str
    command: str
    answer: str


radio = Protocol(name='PenguinRadio', version='1.0.0')


@radio.on_message(model=RadioRequest, replies=RadioResponse)
async def on_request(ctx: Context, sender: str, msg: RadioRequest):
    if len(msg.run_id) > 64 or len(msg.command) > 256:
        return
    try:
        await ctx.send(sender, RadioResponse(run_id=msg.run_id, role=ROLE,
                                            command=msg.command, answer=reply(ROLE, msg.command)))
    except Exception:
        ctx.logger.exception('Failed to send RadioResponse')


@channel.on_message(ChatMessage)
async def on_chat(ctx: Context, sender: str, msg: ChatMessage):
    try:
        ack = ChatAcknowledgement(timestamp=datetime.now(timezone.utc), acknowledged_msg_id=msg.msg_id)
        await ctx.send(sender, ack)
        text = ' '.join(c.text for c in msg.content if isinstance(c, TextContent)).strip()
        if not text:
            return
        answer = reply(ROLE, text)
        content = [TextContent(type='text', text=answer)]
        if not answer.startswith('Try '):
            content.append(EndSessionContent(type='end-session'))
        await ctx.send(sender, ChatMessage(timestamp=datetime.now(timezone.utc), msg_id=uuid4(), content=content))
    except Exception:
        ctx.logger.exception('Failed to handle ChatMessage')


@channel.on_message(ChatAcknowledgement)
async def on_ack(ctx: Context, sender: str, msg: ChatAcknowledgement):
    pass


agent.include(radio)
agent.include(channel, publish_manifest=not __name__.startswith('agents.'))
if __name__ == '__main__':
    agent.run()
