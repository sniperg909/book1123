from flask import Flask, render_template, request, jsonify
import json
import os

app = Flask(__name__)
# Ensure the 'static' folder is correctly configured for Flask to find CSS/JS
app.config['STATIC_FOLDER'] = 'static'
DATA_FILE = 'data.json'

# --- Data Management Functions ---

def load_memories():
    """Loads memories from the JSON file."""
    # Ensure data file exists when the app starts
    if not os.path.exists(DATA_FILE):
        return []
    try:
        with open(DATA_FILE, 'r', encoding='utf-8') as f:
            # Handle empty file case
            content = f.read()
            return json.loads(content) if content else []
    except Exception as e:
        print(f"Error loading data: {e}")
        return []

def save_memories(memories):
    """Saves memories to the JSON file."""
    try:
        with open(DATA_FILE, 'w', encoding='utf-8') as f:
            json.dump(memories, f, indent=4, ensure_ascii=False)
    except Exception as e:
        print(f"Error saving data: {e}")

# --- Flask Routes (API Endpoints) ---

@app.route('/')
def index():
    """Renders the main page."""
    return render_template('index.html')

@app.route('/api/memories', methods=['GET'])
def get_memories():
    """API endpoint to get all memories."""
    memories = load_memories()
    return jsonify(memories)

@app.route('/api/save', methods=['POST'])
def save_data():
    """API endpoint to save (create/update) a memory."""
    new_memory = request.json
    memories = load_memories()

    # If memory has an ID, update it
    if 'id' in new_memory and new_memory['id']:
        found = False
        for i, memory in enumerate(memories):
            if memory.get('id') == new_memory['id']:
                memories[i] = new_memory
                found = True
                break
        if not found:
            return jsonify({"success": False, "message": "Memory not found for update"}), 404
    else:
        # Assign a new unique ID (using timestamp for simplicity)
        new_id = int(os.environ.get('ID_COUNTER', len(memories) + 1)) * 1000 + len(memories) + 1
        new_memory['id'] = new_id
        memories.append(new_memory)

    save_memories(memories)
    return jsonify({"success": True, "memory": new_memory})

@app.route('/api/delete/<int:memory_id>', methods=['DELETE'])
def delete_data(memory_id):
    """API endpoint to delete a memory by ID."""
    memories = load_memories()
    memories = [m for m in memories if m.get('id') != memory_id]
    save_memories(memories)
    return jsonify({"success": True, "message": f"Memory {memory_id} deleted"})

# Initialize data.json if it doesn't exist
if not os.path.exists(DATA_FILE):
    save_memories([])

# Standard Flask run block (optional for Gunicorn, but useful for local testing)
if __name__ == '__main__':
    # Ensure folder structure for local testing
    if not os.path.exists('templates'): os.makedirs('templates')
    if not os.path.exists('static'): os.makedirs('static')
    app.run(debug=True)