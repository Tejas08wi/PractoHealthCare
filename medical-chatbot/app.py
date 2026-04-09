import streamlit as st
from chatbot.memory import Memory
from chatbot.engine import generate_reply

# Page config
st.set_page_config(page_title="AI Medical Assistant", layout="centered")

st.title("🩺 AI Medical Assistant")

# Initialize chat messages FIRST
if "messages" not in st.session_state:
    st.session_state.messages = []

# Initialize memory
if "memory" not in st.session_state:
    st.session_state.memory = Memory()

    # Intro message (only once)
    intro = "Hi, I am Medica, a medical assistant chatbot. I can help you understand your symptoms."

    st.session_state.messages.append({
        "role": "assistant",
        "content": intro
    })

# Show previous chat messages
for msg in st.session_state.messages:
    with st.chat_message(msg["role"]):
        st.write(msg["content"])

# Chat input
user_input = st.chat_input("Enter your text here")

if user_input:
    # Store user message
    st.session_state.messages.append({
        "role": "user",
        "content": user_input
    })

    with st.chat_message("user"):
        st.write(user_input)

    # Generate bot response
    response = generate_reply(st.session_state.memory, user_input)

    # Store bot response
    st.session_state.messages.append({
        "role": "assistant",
        "content": response
    })

    with st.chat_message("assistant"):
        st.write(response)