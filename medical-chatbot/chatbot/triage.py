def is_serious(text):
    red_flags = [
        "chest pain",
        "breathing problem",
        "fainting",
        "blood",
        "severe pain"
    ]

    text = text.lower()
    return any(flag in text for flag in red_flags)