import sys
import os
from flask import Flask, render_template, request, jsonify

# Connect to your existing core backend
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))
from core.src.managers import TaskManager

app = Flask(__name__)
manager = TaskManager()

@app.route('/')
def home():
    # Serves the HTML webpage
    return render_template('index.html')

@app.route('/api/tasks', methods=['GET'])
def get_tasks():
    # Fetch all tasks, sort them, and send them to the webpage as JSON data
    tasks = manager.get_tasks()
    tasks.sort(key=lambda t: (
        t.date if t.date else "9999-12-31",
        int(t.task_order) if t.task_order is not None else 999,
        int(t.priority) if t.priority is not None else 999
    ))
    
    return jsonify([t.__dict__ for t in tasks])

@app.route('/api/tasks', methods=['POST'])
def add_task():
    data = request.json
    manager.create_task(
        title=data.get('title'),
        description=data.get('description', ''),
        task_type=data.get('type', 'general'),
        date=data.get('date', ''),
        priority=int(data.get('priority', 0)),
        task_order=int(data.get('task_order', 0)),
        recurrence=data.get('recurrence', 'none')
    )
    return jsonify({"status": "success"})

@app.route('/api/tasks/<int:task_id>', methods=['PUT'])
def update_task(task_id):
    data = request.json
    manager.modify_task(
        task_id=task_id,
        title=data.get('title'),
        description=data.get('description', ''),
        status=data.get('status', 'pending'),
        task_type=data.get('type', 'general'),
        date=data.get('date', ''),
        priority=int(data.get('priority', 0)),
        task_order=int(data.get('task_order', 0)),
        recurrence=data.get('recurrence', 'none')
    )
    return jsonify({"status": "success"})

@app.route('/api/tasks/<int:task_id>', methods=['DELETE'])
def delete_task(task_id):
    manager.remove_task(task_id)
    return jsonify({"status": "success"})

if __name__ == '__main__':
    app.run(debug=True, port=5000)
