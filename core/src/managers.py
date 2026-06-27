from database import Database
from models import Task

class TaskManager:
    def __init__(self):
        self.db = Database()

    def create_task(self, title, description="", task_type="general", date=None, priority=0, task_order=0, recurrence="none"):
        task = Task(title=title, description=description, task_type=task_type, date=date, priority=priority, task_order=task_order, recurrence=recurrence)
        task_id = self.db.insert_task(task.title, task.description, task.status, task.type, task.date, task.priority, task.task_order, task.recurrence)
        task.id = task_id
        return task

    def get_tasks(self, n=None):
        rows = self.db.fetch_tasks(n)
        tasks = []
        for row in rows:
            task = Task(task_id=row[0], title=row[1], description=row[2], status=row[3], task_type=row[4], date=row[5], priority=row[6], task_order=row[7], recurrence=row[8])
            tasks.append(task)
        return tasks

    def modify_task(self, task_id, title, description, status, task_type, date, priority, task_order, recurrence):
        self.db.update_task(task_id, title, description, status, task_type, date, priority, task_order, recurrence)

    def remove_task(self, task_id):
        self.db.delete_task(task_id)

    def delete_all_tasks(self):
        self.cursor.execute("DELETE FROM tasks")
        self.conn.commit()
