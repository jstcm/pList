import sqlite3

class Database:
    def __init__(self, db_name="app.db"):
        self.conn = sqlite3.connect(db_name, check_same_thread=False)
        self.cursor = self.conn.cursor()
        self.create_tables()
    
    def create_tables(self):
        self.cursor.execute("""
            CREATE TABLE IF NOT EXISTS tasks (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT,
                description TEXT,
                status TEXT,
                type TEXT,
                date TEXT,
                priority INTEGER,
                task_order INTEGER,
                recurrence TEXT
            )
        """)
        self.conn.commit()
    
    def insert_task(self, title, description, status, type, date, priority, task_order, recurrence):
        self.cursor.execute("""
            INSERT INTO tasks (title, description, status, type, date, priority, task_order, recurrence)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (title, description, status, type, date, priority, task_order, recurrence))
        self.conn.commit()
        return self.cursor.lastrowid
    
    def fetch_tasks(self, n=None):
        if n is not None:
            self.cursor.execute("SELECT id, title, description, status, type, date, priority, task_order, recurrence FROM tasks LIMIT ?", (n,))
        else:
            self.cursor.execute("SELECT id, title, description, status, type, date, priority, task_order, recurrence FROM tasks")
        return self.cursor.fetchall()
    
    def update_task(self, task_id, title, description, status, type, date, priority, task_order, recurrence):
        self.cursor.execute("""
            UPDATE tasks SET title = ?, description = ?, status = ?, type = ?, date = ?, priority = ?, task_order = ?, recurrence = ? WHERE id = ?
        """, (title, description, status, type, date, priority, task_order, recurrence, task_id))
        self.conn.commit()

    def delete_task(self, task_id):
        self.cursor.execute("DELETE FROM tasks WHERE id = ?", (task_id,))
        self.conn.commit()
