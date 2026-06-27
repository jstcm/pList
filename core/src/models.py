class Task:
    def __init__(self, title, description="", status="pending", task_type="general", date=None, priority=0, task_order=0, recurrence="none", task_id=None):
        self.id = task_id
        self.title = title
        self.description = description
        self.status = status
        self.type = task_type
        self.date = date
        self.priority = priority
        self.task_order = task_order
        self.recurrence = recurrence
