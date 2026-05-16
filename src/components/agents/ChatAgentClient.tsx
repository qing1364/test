"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Bot, Loader2, MessageSquarePlus, Send, UserRound } from "lucide-react";

type Conversation = {
  id: string;
  title: string;
  updatedAt: string | Date;
};

type Message = {
  id: string;
  role: "USER" | "ASSISTANT";
  status: "SENT" | "FAILED";
  content: string;
  createdAt: string | Date;
};

export function ChatAgentClient({
  agentId,
  conversations,
  activeConversationId,
  initialMessages,
  examples
}: {
  agentId: string;
  conversations: Conversation[];
  activeConversationId?: string;
  initialMessages: Message[];
  examples: string[];
}) {
  const router = useRouter();
  const [conversationId, setConversationId] = useState(activeConversationId);
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const sortedConversations = useMemo(
    () =>
      [...conversations].sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      ),
    [conversations]
  );

  useEffect(() => {
    setConversationId(activeConversationId);
    setMessages(initialMessages);
  }, [activeConversationId, initialMessages]);

  async function sendMessage(text = query) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    setError("");
    setLoading(true);
    setQuery("");

    const optimisticUser: Message = {
      id: `local-user-${Date.now()}`,
      role: "USER",
      status: "SENT",
      content: trimmed,
      createdAt: new Date().toISOString()
    };
    setMessages((current) => [...current, optimisticUser]);

    try {
      const response = await fetch(`/api/agents/${agentId}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: trimmed,
          conversationId
        })
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error?.message ?? "发送失败");
      }

      setConversationId(payload.conversationId);
      setMessages((current) => [...current, payload.assistantMessage]);
      router.replace(`/agents/${agentId}?conversation=${payload.conversationId}`);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "发送失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="chat-layout">
      <aside className="conversation-panel">
        <button
          className="primary-button"
          onClick={() => {
            setConversationId(undefined);
            setMessages([]);
            router.replace(`/agents/${agentId}`);
          }}
          type="button"
        >
          <MessageSquarePlus size={17} />
          新建会话
        </button>
        <div className="conversation-list">
          {sortedConversations.map((conversation) => (
            <button
              className={conversation.id === conversationId ? "conversation-item active" : "conversation-item"}
              key={conversation.id}
              onClick={() => router.push(`/agents/${agentId}?conversation=${conversation.id}`)}
              type="button"
            >
              <strong>{conversation.title}</strong>
              <span>{new Date(conversation.updatedAt).toLocaleString("zh-CN")}</span>
            </button>
          ))}
          {sortedConversations.length === 0 ? (
            <p className="muted">还没有会话，先向智能体提一个问题。</p>
          ) : null}
        </div>
      </aside>

      <div className="chat-panel">
        <div className="chat-messages">
          {messages.length === 0 ? (
            <div className="empty-chat">
              <Bot size={36} />
              <h2>电商客服已就绪</h2>
              <p className="muted">可以咨询跨境电商规则、商品素材、平台运营和售前售后问题。</p>
              <div className="prompt-chips">
                {examples.map((example) => (
                  <button key={example} onClick={() => sendMessage(example)} type="button">
                    {example}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((message) => (
              <div className={`message ${message.role === "USER" ? "user" : "assistant"}`} key={message.id}>
                <span className="message-avatar">
                  {message.role === "USER" ? <UserRound size={16} /> : <Bot size={16} />}
                </span>
                <div className="message-bubble">
                  <p>{message.content}</p>
                  {message.status === "FAILED" ? <span className="message-error">调用失败</span> : null}
                </div>
              </div>
            ))
          )}
          {loading ? (
            <div className="message assistant">
              <span className="message-avatar">
                <Bot size={16} />
              </span>
              <div className="message-bubble muted">
                <Loader2 size={16} /> 正在思考...
              </div>
            </div>
          ) : null}
        </div>

        {error ? <div className="alert">{error}</div> : null}
        <form
          className="chat-composer"
          onSubmit={(event) => {
            event.preventDefault();
            void sendMessage();
          }}
        >
          <textarea
            placeholder="输入客户问题，例如：产品标题里同时出现泰文和英文算重复吗？"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void sendMessage();
              }
            }}
          />
          <button className="primary-button" disabled={loading || !query.trim()} type="submit">
            {loading ? <Loader2 size={17} /> : <Send size={17} />}
            发送
          </button>
        </form>
      </div>
    </section>
  );
}
