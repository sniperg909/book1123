document.addEventListener('DOMContentLoaded', () => {
    const cardContainer = document.getElementById('cardContainer');
    const addCardBtn = document.getElementById('addCardBtn');
    const loadingScreen = document.getElementById('loadingScreen');
    
    // Modal elements
    const editModal = document.getElementById('editModal');
    const modalId = document.getElementById('modalId');
    const modalTitle = document.getElementById('modalTitle');
    const modalDate = document.getElementById('modalDate');
    const modalContent = document.getElementById('modalContent');
    const saveCardBtn = document.getElementById('saveCardBtn');
    const closeModalBtn = document.getElementById('closeModalBtn');

    // --- Utility Functions ---

    const showLoading = () => {
        loadingScreen.classList.add('active');
    };

    const hideLoading = () => {
        // Delay hiding slightly so the animation is visible
        setTimeout(() => {
            loadingScreen.classList.remove('active');
        }, 800); 
    };

    // --- Data Management Functions (API Calls to Flask) ---

    const fetchMemories = async () => {
        showLoading();
        try {
            const response = await fetch('/api/memories');
            if (!response.ok) throw new Error('Failed to fetch memories');
            const memories = await response.json();
            renderCards(memories);
        } catch (error) {
            console.error("Error loading data:", error);
            // Fallback for visual clarity if API fails
            cardContainer.innerHTML = '<p style="color:red; font-size:1.2em;">Error loading data. Check server status.</p>';
        } finally {
            hideLoading();
        }
    };

    const saveMemory = async (memoryData) => {
        showLoading();
        try {
            const response = await fetch('/api/save', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(memoryData)
            });
            if (!response.ok) throw new Error('Failed to save memory');
            
            // Re-fetch all memories to update the list and render the new/updated card
            await fetchMemories(); 
        } catch (error) {
            console.error("Error saving data:", error);
            alert("Could not save memory. Please check the server connection.");
        } finally {
            hideLoading();
        }
    };

    const deleteMemory = async (id) => {
        showLoading();
        try {
            const response = await fetch(`/api/delete/${id}`, {
                method: 'DELETE',
            });
            if (!response.ok) throw new Error('Failed to delete memory');
            
            await fetchMemories();
        } catch (error) {
            console.error("Error deleting data:", error);
            alert("Could not delete memory.");
        } finally {
            hideLoading();
        }
    };

    // --- Rendering and UI Functions ---

    const createCardHTML = (memory) => {
        const div = document.createElement('div');
        div.className = 'memory-card';
        div.dataset.id = memory.id;

        div.innerHTML = `
            <div class="card-header">
                <h2>${memory.title || 'Untitled Memory'}</h2>
                <span class="card-date">${memory.date || 'No Date'}</span>
            </div>
            <p class="card-content">${memory.content || 'Click to edit and add your story...'}</p>
            <button class="delete-btn" data-id="${memory.id}">
                <i class="fas fa-times-circle"></i>
            </button>
        `;

        // Attach event listeners to the card and its delete button
        div.addEventListener('click', (e) => {
            // Check if the click was on the delete button
            if (e.target.closest('.delete-btn')) return;
            openModal(memory);
        });

        div.querySelector('.delete-btn').addEventListener('click', (e) => {
            e.stopPropagation(); // Stop the card's open event
            if (confirm("Are you sure you want to delete this memory?")) {
                deleteMemory(memory.id);
            }
        });

        return div;
    };

    const renderCards = (memories) => {
        cardContainer.innerHTML = ''; 
        // Sort by ID in descending order (newest created cards first)
        memories.sort((a, b) => b.id - a.id).forEach(memory => {
            cardContainer.appendChild(createCardHTML(memory));
        });
    };

    // --- Modal Functions ---

    const openModal = (memory) => {
        // Populate modal with card data
        modalId.value = memory.id || '';
        modalTitle.value = memory.title || 'A New Entry';
        modalDate.value = memory.date || new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
        modalContent.value = memory.content || '';

        editModal.classList.add('open');
        // modalTitle.focus(); // Focus on the title input for immediate editing
    };

    const closeModal = () => {
        editModal.classList.remove('open');
    };

    // --- Event Listeners ---

    addCardBtn.addEventListener('click', () => {
        const newMemory = {
            id: null,
            title: 'A New Entry',
            date: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
            content: 'Write your fresh story here...'
        };
        openModal(newMemory);
    });

    closeModalBtn.addEventListener('click', closeModal);

    saveCardBtn.addEventListener('click', async () => {
        const memoryData = {
            id: modalId.value ? parseInt(modalId.value) : null,
            title: modalTitle.value.trim() || 'Untitled Memory',
            date: modalDate.value.trim() || 'No Date',
            content: modalContent.value.trim() || 'No content written.'
        };

        await saveMemory(memoryData);
        closeModal();
    });

    // Start everything by fetching the data
    fetchMemories();
});