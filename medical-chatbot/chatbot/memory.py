class Memory:
    def __init__(self):
        self.chat_history = []
        self.stage = "start"  # start → symptoms → followup

    def add(self, role, text):
        self.chat_history.append({"role": role, "content": text})