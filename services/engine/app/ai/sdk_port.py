"""pydantic-ai FunctionModel adapter. The router tests call the text port directly."""

from __future__ import annotations

from pydantic_ai.messages import (
    ModelMessage,
    ModelRequest,
    ModelResponse,
    SystemPromptPart,
    TextPart,
    UserPromptPart,
)
from pydantic_ai.models.function import AgentInfo, FunctionModel

from app.ai.ports import GeneratePort
from app.ai.route_table import TaskName, select_route


def bind_text_model(generate: GeneratePort, model_name: str) -> FunctionModel:
    def respond(messages: list[ModelMessage], _info: AgentInfo) -> ModelResponse:
        text = generate(message_text(messages))
        return ModelResponse(parts=[TextPart(content=text)])

    return FunctionModel(respond, model_name=model_name)


def routed_function_model(task: TaskName, generate: GeneratePort) -> FunctionModel:
    route = select_route(task)
    return bind_text_model(generate, f"{route.model_family}:{route.model_id}")


def message_text(messages: list[ModelMessage]) -> str:
    lines: list[str] = []
    for message in messages:
        lines.extend(_lines(message))
    return "\n".join(lines)


def _lines(message: ModelMessage) -> list[str]:
    if isinstance(message, ModelRequest):
        return _request_lines(message)
    if isinstance(message, ModelResponse):
        return _response_lines(message)
    return []


def _request_lines(message: ModelRequest) -> list[str]:
    lines: list[str] = []
    if message.instructions is not None:
        lines.append(message.instructions)
    for part in message.parts:
        text = _visible_part(part)
        if text is not None:
            lines.append(text)
    return lines


def _visible_part(part: object) -> str | None:
    if isinstance(part, SystemPromptPart):
        return part.content
    if isinstance(part, UserPromptPart) and isinstance(part.content, str):
        return part.content
    return None


def _response_lines(message: ModelResponse) -> list[str]:
    lines: list[str] = []
    for part in message.parts:
        if isinstance(part, TextPart):
            lines.append(part.content)
    return lines
