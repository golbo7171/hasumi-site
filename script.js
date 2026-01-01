document.addEventListener("DOMContentLoaded", function() {
    
    // --- スクロールアニメーション ---
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) entry.target.classList.add("visible");
        });
    }, { threshold: 0.1 });
    document.querySelectorAll('.fade-in').forEach(el => observer.observe(el));


    // ==========================================
    // 1. SEARCH機能 (特定エピソード検索)
    // ==========================================
    const searchBtn = document.getElementById('searchBtn');
    const showNameInput = document.getElementById('showNameInput');
    const seasonInput = document.getElementById('seasonInput');
    const episodeInput = document.getElementById('episodeInput');
    const resultsContainer = document.getElementById('searchResults');

    async function searchEpisode() {
        const name = showNameInput.value.trim();
        const season = seasonInput.value.trim();
        const episode = episodeInput.value.trim();

        if (!name || !season || !episode) {
            alert("タイトル、シーズン、エピソード番号をすべて入力してください");
            return;
        }

        resultsContainer.innerHTML = '<p style="text-align:center; color:#aaa;">Searching...</p>';

        try {
            const showRes = await fetch(`https://api.tvmaze.com/singlesearch/shows?q=${name}`);
            if (!showRes.ok) {
                resultsContainer.innerHTML = '<p>Drama not found.</p>';
                return;
            }
            const showData = await showRes.json();
            const showId = showData.id;

            const epRes = await fetch(`https://api.tvmaze.com/shows/${showId}/episodebynumber?season=${season}&number=${episode}`);
            if (!epRes.ok) {
                resultsContainer.innerHTML = '<p>Episode not found. (Check season/episode number)</p>';
                return;
            }
            const epData = await epRes.json();

            resultsContainer.innerHTML = '';
            
            const image = epData.image ? epData.image.original : (showData.image ? showData.image.medium : 'https://via.placeholder.com/300x200?text=No+Img');
            let summary = epData.summary ? epData.summary.replace(/<[^>]*>/g, '') : 'No summary available.';

            const html = `
                <div class="drama-card">
                    <img src="${image}" alt="Episode Image">
                    <div class="drama-info">
                        <h3>${epData.name}</h3>
                        <span class="ep-meta">
                            ${showData.name} | Season ${season}, Episode ${episode} | 
                            Aired: ${epData.airdate || 'N/A'}
                        </span>
                        <p>${summary}</p>
                        <a href="${epData.url}" target="_blank" class="btn">VIEW ON TVMAZE</a>
                    </div>
                </div>
            `;
            resultsContainer.insertAdjacentHTML('beforeend', html);

        } catch (error) {
            console.error(error);
            resultsContainer.innerHTML = '<p style="color:red;">Error fetching data.</p>';
        }
    }

    searchBtn.addEventListener('click', searchEpisode);


    // ==========================================
    // 2. ToDo機能 (横線・状態保存機能付き)
    // ==========================================
    const todoInput = document.getElementById('todoInput');
    const addTodoBtn = document.getElementById('addTodoBtn');
    const todoList = document.getElementById('todoList');

    // ★読み込み時に保存されたToDoを表示
    loadTodos();

    function addTodo() {
        const text = todoInput.value.trim();
        if(text === '') return;
        
        // 新規作成時は完了していない(false)状態で作成
        createTodoElement(text, false);
        
        saveTodos();
        todoInput.value = '';
    }

    // ★リスト要素を作成する関数
    function createTodoElement(text, completed) {
        const li = document.createElement('li');
        
        // spanにクラスをつけて管理しやすくする
        li.innerHTML = `<span class="todo-text">${text}</span><span class="delete-btn">DELETE</span>`;
        
        const textSpan = li.querySelector('.todo-text');

        // ★もし読み込み時に完了状態なら、クラスを付与しておく
        if (completed) {
            textSpan.classList.add('completed');
        }

        // ★文字をクリックした時の動作（横線の切り替え）
        textSpan.addEventListener('click', () => {
            textSpan.classList.toggle('completed'); 
            saveTodos(); // 状態が変わったので保存
        });
        
        // 削除ボタンの動作
        li.querySelector('.delete-btn').addEventListener('click', () => {
            li.remove();
            saveTodos();
        });
        
        todoList.appendChild(li);
    }

    // ★現在のリストの状態（文字と横線の有無）を保存する
    function saveTodos() {
        const todos = [];
        document.querySelectorAll('#todoList li').forEach(li => {
            const span = li.querySelector('.todo-text');
            todos.push({
                text: span.textContent,
                completed: span.classList.contains('completed')
            });
        });
        // 'myTodosV2'という新しいキーで保存
        localStorage.setItem('myTodosV2', JSON.stringify(todos));
    }

    // ★ブラウザからリストを読み込む
    function loadTodos() {
        const todos = JSON.parse(localStorage.getItem('myTodosV2')) || [];
        todos.forEach(todo => {
            createTodoElement(todo.text, todo.completed);
        });
    }

    addTodoBtn.addEventListener('click', addTodo);
    todoInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') addTodo(); });


    // ==========================================
    // 3. Diary機能 (アコーディオン開閉 & スクロール)
    // ==========================================
    const diaryText = document.getElementById('diaryText');
    const saveDiaryBtn = document.getElementById('saveDiaryBtn');
    const diaryEntries = document.getElementById('diaryEntries');

    loadEntries();

    function saveEntry() {
        const text = diaryText.value.trim();
        if(text === '') return;

        const id = Date.now();
        const date = new Date().toLocaleString('ja-JP');
        const entry = { id: id, date: date, text: text };

        let entries = getEntriesFromStorage();
        entries.unshift(entry);
        localStorage.setItem('myDiaryEntries', JSON.stringify(entries));

        renderEntry(entry);
        diaryText.value = '';
    }

    function renderEntry(entry) {
        const div = document.createElement('div');
        div.className = 'diary-card';
        div.dataset.id = entry.id;

        // ★ヘッダーと中身を分けたHTML構造
        div.innerHTML = `
            <div class="diary-header">
                <span class="diary-date">${entry.date}</span>
                <button class="diary-delete">DELETE</button>
            </div>
            <div class="diary-body">
                <p>${entry.text.replace(/\n/g, '<br>')}</p>
            </div>
        `;

        // ★アコーディオン動作：ヘッダーをクリックしたら開閉
        const header = div.querySelector('.diary-header');
        header.addEventListener('click', function(e) {
            // 削除ボタンを押したときは開閉させない
            if (e.target.classList.contains('diary-delete')) return;
            div.classList.toggle('active');
        });

        // 削除ボタンの動作
        div.querySelector('.diary-delete').addEventListener('click', function(e) {
            e.stopPropagation(); // 親要素へのクリック伝播を止める
            deleteEntry(entry.id, div);
        });

        diaryEntries.insertBefore(div, diaryEntries.firstChild);
    }

    function deleteEntry(id, element) {
        if(!confirm('この日記を削除しますか？')) return;

        let entries = getEntriesFromStorage();
        entries = entries.filter(e => e.id !== id);
        localStorage.setItem('myDiaryEntries', JSON.stringify(entries));

        element.remove();
    }

    function getEntriesFromStorage() {
        return JSON.parse(localStorage.getItem('myDiaryEntries')) || [];
    }

    function loadEntries() {
        diaryEntries.innerHTML = ''; 
        const entries = getEntriesFromStorage();
        entries.forEach(renderEntry);
    }

    saveDiaryBtn.addEventListener('click', saveEntry);


    // ==========================================
    // 4. Links機能 (名前とURL保存)
    // ==========================================
    const linkNameInput = document.getElementById('linkNameInput');
    const linkUrlInput = document.getElementById('linkUrlInput');
    const addLinkBtn = document.getElementById('addLinkBtn');
    const linkList = document.getElementById('linkList');

    loadLinks();

    function addLink() {
        const name = linkNameInput.value.trim();
        const url = linkUrlInput.value.trim();

        if (!name || !url) {
            alert("名前とURLの両方を入力してください");
            return;
        }

        const newLink = {
            id: Date.now(),
            name: name,
            url: url
        };

        let links = getLinksFromStorage();
        links.push(newLink);
        localStorage.setItem('myLinks', JSON.stringify(links));

        renderLink(newLink);

        linkNameInput.value = '';
        linkUrlInput.value = '';
    }

    function renderLink(link) {
        const li = document.createElement('li');
        li.dataset.id = link.id;
        
        li.innerHTML = `
            <div class="link-content">
                <span class="link-title">${link.name}</span>
                <a href="${link.url}" target="_blank" class="link-url">${link.url}</a>
            </div>
            <button class="link-delete">DELETE</button>
        `;

        li.querySelector('.link-delete').addEventListener('click', function() {
            deleteLink(link.id, li);
        });

        linkList.appendChild(li);
    }

    function deleteLink(id, element) {
        if(!confirm('このリンクを削除しますか？')) return;

        let links = getLinksFromStorage();
        links = links.filter(l => l.id !== id);
        localStorage.setItem('myLinks', JSON.stringify(links));

        element.remove();
    }

    function getLinksFromStorage() {
        return JSON.parse(localStorage.getItem('myLinks')) || [];
    }

    function loadLinks() {
        linkList.innerHTML = '';
        const links = getLinksFromStorage();
        links.forEach(renderLink);
    }

    addLinkBtn.addEventListener('click', addLink);
});