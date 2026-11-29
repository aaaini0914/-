const chatMessages = document.getElementById("chatMessages");
    const imageInput = document.getElementById("imageInput");
    const chatForm = document.getElementById("chatForm");
    const textInput = document.getElementById("textInput");

    // 生徒の入力データを保持（後で講師用画面へ渡す用）
    let currentSession = {
      imageDataUrl: null,
      stuckCategory: "",
      detailText: "",
      status: "idle" // idle | waiting_category | waiting_detail | ready_for_teacher
    };

    function scrollToBottom() {
      chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    function triggerPhotoSelect() {
      imageInput.click();
    }

    // AIメッセージ追加
    function appendAiMessage(htmlContent) {
      const msgDiv = document.createElement("div");
      msgDiv.className = "message ai";
      msgDiv.innerHTML = `
        <div class="avatar">AI</div>
        <div class="bubble">${htmlContent}</div>
      `;
      chatMessages.appendChild(msgDiv);
      scrollToBottom();
    }

    // 生徒メッセージ追加
    function appendUserMessage(htmlContent) {
      const msgDiv = document.createElement("div");
      msgDiv.className = "message user";
      msgDiv.innerHTML = `
        <div class="avatar">自分</div>
        <div class="bubble">${htmlContent}</div>
      `;
      chatMessages.appendChild(msgDiv);
      scrollToBottom();
    }

    // 1. 写真が選択されたときの処理
    imageInput.addEventListener("change", (event) => {
      const file = event.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (e) => {
        currentSession.imageDataUrl = e.target.result;
        currentSession.status = "waiting_category";

        appendUserMessage(`
          この問題がわかりません！
          <img src="${e.target.result}" alt="問題画像" class="preview-img" />
        `);

        setTimeout(() => {
          appendAiMessage(`
            画像を受け取ったよ！<br>
            今どのあたりで止まっているかな？一番近いものをタップしてね。
            <div class="chip-group" id="categoryChips">
              <button type="button" class="chip-btn" onclick="selectCategory('問題の意味がわからない', this)">問題の意味がわからない</button>
              <button type="button" class="chip-btn" onclick="selectCategory('公式・解き方が浮かばない', this)">公式・解き方が浮かばない</button>
              <button type="button" class="chip-btn" onclick="selectCategory('途中式・計算で止まった', this)">途中式・計算で止まった</button>
              <button type="button" class="chip-btn" onclick="selectCategory('答えと合わない', this)">答えと合わない</button>
            </div>
          `);
        }, 300);
      };
      reader.readAsDataURL(file);
    });

    // 2. つまずきカテゴリの選択
    function selectCategory(category, btnElement) {
      // 同じグループのボタンを無効化
      const parentGroup = btnElement.parentElement;
      parentGroup.querySelectorAll("button").forEach((b) => (b.disabled = true));

      currentSession.stuckCategory = category;
      currentSession.status = "waiting_detail";

      appendUserMessage(category);

      setTimeout(() => {
        appendAiMessage(`
          なるほど、「<strong>${category}</strong>」だね。<br>
          下の入力欄から、<strong>「どこまでできたか」や「具体的に引っかかっている箇所」</strong>を一言で教えて！<br>
          <small style="color:#64748b;">例：「2行目の移項から先がわからない」「どの公式を使うか迷っている」</small>
        `);
        textInput.focus();
      }, 300);
    }

    // 3. 自由記述の送信処理
    chatForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = textInput.value.trim();
      if (!text) return;

      appendUserMessage(escapeHtml(text));
      textInput.value = "";

      currentSession.detailText = text;
      currentSession.status = "ready_for_teacher";

      // 講師側画面と連携するためにlocalStorageへ保存
      localStorage.setItem("studentQuestionData", JSON.stringify({
        ...currentSession,
        updatedAt: new Date().toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" })
      }));

      // 待ち時間ミッションの提示（答えは出さない）
      const missionText = getMissionByCategory(currentSession.stuckCategory);

      setTimeout(() => {
        appendAiMessage(`
          整理できたね！今の内容を<strong>先生のタブレットに共有したよ</strong>。<br>
          先生が来るまで、次のミッションを進めながら待っていよう！
          <div class="mission-box">
            <span class="mission-title">⏳ 先生を待つ間のミッション</span>
            ${missionText}
          </div>
          <div class="chip-group">
            <button type="button" class="chip-btn" onclick="resetChat()">
              🔄 解説が終わった（次の問題へ）
            </button>
          </div>
        `);
      }, 400);
    });

    // カテゴリ別の待ち時間指示（答えを教えず思考を促す）
    function getMissionByCategory(category) {
      switch (category) {
        case "問題の意味がわからない":
          return "問題文に出てくる「わかっている数値」と「最終的に求めたいもの」に下線を引いて整理しておこう！";
        case "公式・解き方が浮かばない":
          return "教科書やノートの前のページを見て、似た形の例題で使われている公式を1つ探してみよう！";
        case "途中式・計算で止まった":
          return "止まった行の1つ前までの計算に符号ミスや書き間違いがないか、見直してみよう！";
        default:
          return "自分が書いた途中式を見返して、「一番自信がない部分」に印をつけて先生が来たらすぐ指差せるようにしよう！";
      }
    }

    // リセット（次の問題用）
    function resetChat() {
      location.reload();
    }

    // XSS対策の簡易エスケープ
    function escapeHtml(str) {
      return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
    }