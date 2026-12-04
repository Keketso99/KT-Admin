// =====================================
// DEPOSIT MANAGEMENT
// =====================================


// =====================================
// LIVE DATA (populated from Supabase)
// =====================================

let deposits = {};


// =====================================
// METHOD LABEL HELPER
// =====================================

function formatDepositMethodLabel(method, network){

    return KTNetwork.label(method, network);

}


// =====================================
// LOAD DEPOSITS FROM SUPABASE
// =====================================

function loadDeposits(){

    KTNetwork.listWithSnapshot(
        "deposits",
        "id, user_id, amount_zar, method, network, transaction_ref, proof_url, status, created_at, profiles(username, surname, phone, email)",
        "paid_to_title, paid_to_details, sender_details"
    )

        .then(({ data, error }) => {

            if(error){

                console.error("Failed to load deposits:", error);

                return;

            }

            deposits = {};

            data.forEach(row => {

                deposits[row.id] = {

                    id: row.id,

                    user: row.profiles ? row.profiles.username : "Unknown",

                    userId: row.user_id,

                    fullName: row.profiles
                        ? ((row.profiles.username || "") + " " + (row.profiles.surname || "")).trim() || "Unknown"
                        : "Unknown",

                    phone: (row.profiles && row.profiles.phone) || "—",

                    email: (row.profiles && row.profiles.email) || "—",

                    method: formatDepositMethodLabel(row.method, row.network),

                    rawMethod: row.method,

                    // saved when the deposit was made - never changes afterwards
                    paidTo: ((row.paid_to_title || "") && (row.paid_to_details || "") && row.paid_to_title !== row.paid_to_details
                        ? row.paid_to_title + "\n" : "") + (row.paid_to_details || ""),

                    senderDetails: row.sender_details || "",

                    transaction: row.transaction_ref || "—",

                    amount: "M " + Number(row.amount_zar).toLocaleString("en-US"),

                    date: new Date(row.created_at).toLocaleDateString("en-US", {
                        day: "2-digit", month: "short", year: "numeric"
                    }),

                    status: row.status.charAt(0).toUpperCase() + row.status.slice(1),

                    proof: row.proof_url || ""

                };

            });

            renderDepositTables();

            updateDepositStats();

        });

}



// =====================================
// INIT DEPOSITS
// =====================================

function initDeposits(){

    console.log("Deposits initialized");

    if(window.KTPager){
        ["pendingDepositsList", "approvedDepositsList", "rejectedDepositsList"].forEach(function(id){
            KTPager.attach(document.getElementById(id), { rows: "tr" });
        });
    }


    // Load real data (renders + updates stats when it arrives)

    loadDeposits();

    if(window.KTRealtime){
        KTRealtime.register("deposits", ["deposits"], loadDeposits);
    }


    // Show Pending by default

    showDepositTab("pending");

}



// =====================================
// UPDATE DEPOSIT STATISTICS
// =====================================

function updateDepositStats(){

    let pending = 0;

    let approved = 0;

    let rejected = 0;


    Object.values(deposits).forEach(deposit => {

        if(deposit.status === "Pending"){

            pending++;

        }

        else if(deposit.status === "Approved"){

            approved++;

        }

        else if(deposit.status === "Rejected"){

            rejected++;

        }

    });



    // =================================
    // UPDATE COUNTERS
    // =================================

    const pendingCount =
        document.getElementById("dpendingCount");

    const approvedCount =
        document.getElementById("dapprovedCount");

    const rejectedCount =
        document.getElementById("drejectedCount");


    if(pendingCount){

        pendingCount.textContent = pending;

    }


    if(approvedCount){

        approvedCount.textContent = approved;

    }


    if(rejectedCount){

        rejectedCount.textContent = rejected;

    }

}

// =====================================
// SHOW EMPTY DEPOSIT MESSAGE
// =====================================

function showEmptyDepositMessage(
    list,
    message,
    columnCount
){

    if(!list) return;


    list.innerHTML = `

        <tr class="empty-deposit-row">

            <td colspan="${columnCount}">

                <div class="empty-deposit-message">

                    <i class="fa-solid fa-inbox"></i>

                    <span>
                        ${message}
                    </span>

                </div>

            </td>

        </tr>

    `;

}


// =====================================
// RENDER ALL DEPOSIT TABLES
// =====================================

function renderDepositTables(){

    const pendingList =
        document.getElementById("pendingDepositsList");

    const approvedList =
        document.getElementById("approvedDepositsList");

    const rejectedList =
        document.getElementById("rejectedDepositsList");


    // =================================
    // CHECK TABLES
    // =================================

    if(!pendingList ||
       !approvedList ||
       !rejectedList){

        console.warn(
            "Deposit table elements not found"
        );

        return;

    }



    // =================================
    // CLEAR TABLES
    // =================================

    pendingList.innerHTML = "";

    approvedList.innerHTML = "";

    rejectedList.innerHTML = "";



    // =================================
    // GENERATE ROWS
    // =================================
    // NOTE: deposit.id is now a UUID (e.g. "3fa85f64-5717-...").
    // It must be wrapped in quotes inside onclick="..." — an
    // unquoted UUID is invalid JavaScript (the hyphens get read
    // as subtraction), which would silently break every button.

    Object.values(deposits).forEach(deposit => {


        // =================================
        // PENDING
        // =================================

        if(deposit.status === "Pending"){

            pendingList.innerHTML += `

                <tr>

                    <td>
                        ${deposit.user}
                    </td>

                    <td>
                        ${deposit.date}
                    </td>

                    <td>

                        <button
                            class="review-btn"
                            onclick="openDepositReview('${deposit.id}')">

                            Review

                        </button>

                    </td>

                </tr>

            `;

        }



        // =================================
        // APPROVED
        // =================================

        else if(deposit.status === "Approved"){

            approvedList.innerHTML += `

                <tr>

                    <td>
                        ${deposit.user}
                    </td>

                    <td>
                        ${deposit.date}
                    </td>

                    <td>

                        <span class="approved">
                            Approved
                        </span>

                    </td>

                    <td>

                        <button
                            class="view-btn"
                            onclick="openDepositReview('${deposit.id}')">

                            View

                        </button>

                    </td>

                </tr>

            `;

        }



        // =================================
        // REJECTED
        // =================================

        else if(deposit.status === "Rejected"){

            rejectedList.innerHTML += `

                <tr>

                    <td>
                        ${deposit.user}
                    </td>

                    <td>
                        ${deposit.date}
                    </td>

                    <td>

                        <span class="rejected">
                            Rejected
                        </span>

                    </td>

                    <td>

                        <button
                            class="view-btn"
                            onclick="openDepositReview('${deposit.id}')">

                            View

                        </button>

                    </td>

                </tr>

            `;

        }

    });

    // =====================================
    // SHOW EMPTY MESSAGES
    // =====================================

    // Pending
    if(pendingList.children.length === 0){

        showEmptyDepositMessage(
            pendingList,
            "No pending deposit requests",
            3
        );

    }


    // Approved
    if(approvedList.children.length === 0){

        showEmptyDepositMessage(
            approvedList,
            "No approved deposits",
            4
        );

    }


    // Rejected
    if(rejectedList.children.length === 0){

        showEmptyDepositMessage(
            rejectedList,
            "No rejected deposits",
            4
        );

    }

}



// =====================================
// DEPOSIT TABS
// =====================================

function showDepositTab(tab, clickedButton = null){

    // =================================
    // SECTION IDS
    // =================================

    const sectionIds = {

        pending: "dpending",

        approved: "dapproved",

        rejected: "drejected"

    };


    // =================================
    // HIDE ALL SECTIONS
    // =================================

    document
        .querySelectorAll(".deposit-section")
        .forEach(section => {

            section.classList.remove(
                "active-section"
            );

        });



    // =================================
    // REMOVE ACTIVE TAB
    // =================================

    document
        .querySelectorAll(".dtab-btn")
        .forEach(button => {

            button.classList.remove("active");

        });



    // =================================
    // GET SECTION
    // =================================

    const sectionId =
        sectionIds[tab];


    const section =
        document.getElementById(sectionId);


    // =================================
    // SHOW SECTION
    // =================================

    if(section){

        section.classList.add(
            "active-section"
        );

    }



    // =================================
    // ACTIVATE BUTTON
    // =================================

    if(clickedButton){

        clickedButton.classList.add("active");

    }

    else{

        const buttons =
            document.querySelectorAll(".dtab-btn");


        if(tab === "pending" && buttons[0]){

            buttons[0].classList.add("active");

        }

        else if(tab === "approved" && buttons[1]){

            buttons[1].classList.add("active");

        }

        else if(tab === "rejected" && buttons[2]){

            buttons[2].classList.add("active");

        }

    }

}



// =====================================
// OPEN DEPOSIT REVIEW MODAL
// =====================================

function openDepositReview(id){
    window.__dReviewOpenId = id;

    const deposit =
        deposits[id];


    // =================================
    // CHECK DEPOSIT
    // =================================

    if(!deposit){

        console.error(
            "Deposit not found:",
            id
        );

        return;

    }



    // =================================
    // USER
    // =================================

    const user =
        document.getElementById(
            "review-user"
        );

    if(user){

        user.textContent =
            deposit.fullName || deposit.user;

    }
    // PHONE / EMAIL / VERIFICATION STATUS
    const rPhone = document.getElementById("review-phone");
    if(rPhone) rPhone.textContent = deposit.phone || "—";

    const rEmail = document.getElementById("review-email");
    if(rEmail) rEmail.textContent = deposit.email || "—";

    // VERIFICATION (KYC) STATUS: the user's latest KYC submission —
    // Pending / Approved / Rejected, "Reset" when it was reset for resubmission, "Not submitted" when none.
    const rStatus = document.getElementById("review-status");
    if(rStatus){
        const setKyc = function(label){
            rStatus.textContent = label;
            rStatus.className = "review-status review-status-" + label.toLowerCase().replace(/\s+/g, "-");
        };
        setKyc("Loading...");
        const kycWanted = id;
        sb.from("kyc_submissions")
            .select("status, needs_resubmission, created_at")
            .eq("user_id", deposit.userId)
            .order("created_at", { ascending: false })
            .limit(1)
            .then(function(res){
                if(window.__dReviewOpenId !== kycWanted) return;   // another request was opened meanwhile
                if(res.error){ setKyc("—"); return; }
                const k = res.data && res.data[0];
                if(!k){ setKyc("Not submitted"); return; }
                setKyc(k.needs_resubmission ? "Reset" : (k.status.charAt(0).toUpperCase() + k.status.slice(1)));
            }, function(){
                if(window.__dReviewOpenId === kycWanted) setKyc("—");
            });
    }




    // =================================
    // METHOD
    // =================================

    const method =
        document.getElementById(
            "review-method"
        );

    if(method){

        method.textContent =
            deposit.method;

    }

    // LINKED DETAIL (wallet address / mobile number / account number the user linked)
    const dLinked = document.getElementById("dreview-linked");
    const dLinkedLabel = document.getElementById("dreview-linked-label");
    if(dLinked){
        if(dLinkedLabel) dLinkedLabel.textContent = KTNetwork.linkedLabel(deposit.rawMethod);
        dLinked.textContent = deposit.senderDetails || "—";
    }

    // PAID TO: the company payment details shown to the user when this deposit was made
    const dPaidTo = document.getElementById("dreview-paidto");
    if(dPaidTo) dPaidTo.textContent = deposit.paidTo || "—";



    // =================================
    // TRANSACTION ID
    // =================================

    const transaction =
        document.getElementById(
            "review-transaction"
        );

    if(transaction){

        transaction.textContent =
            deposit.transaction;

    }

    // Copy icon only makes sense when there is a real transaction ID.
    const copyBtn =
        document.getElementById(
            "review-transaction-copy"
        );

    if(copyBtn){

        copyBtn.classList.toggle(
            "hidden",
            !deposit.transaction ||
            deposit.transaction === "—"
        );

        copyBtn.innerHTML =
            '<i class="fa-regular fa-copy"></i>';

    }



    // =================================
    // AMOUNT
    // =================================

    const amount =
        document.getElementById(
            "review-amount"
        );

    if(amount){

        amount.textContent =
            deposit.amount;

    }



    // =================================
    // DATE
    // =================================

    const date =
        document.getElementById(
            "review-date"
        );

    if(date){

        date.textContent =
            deposit.date;

    }



    // =================================
    // PAYMENT PROOF
    // =================================

    const image =
        document.getElementById(
            "review-image"
        );

    if(image){

        image.removeAttribute("src");
        ktImgWatch(image);
        ktSignedUrl(deposit.proof || "").then(function(u){
            if(u) image.src = u; else ktImgFail(image);
        }, function(){ ktImgFail(image); });

        if(typeof ktAttachPhotoTools === "function"){
            ktAttachPhotoTools(
                image,
                deposit.proof || "",
                "deposit-proof-" + String(deposit.fullName || "user").replace(/\s+/g, "-") + "-" + String(deposit.id || "").slice(0, 8)
            );
        }

    }



    // =================================
    // OPEN MODAL
    // =================================

    const modal =
        document.getElementById(
            "depositModal"
        );


    if(modal){

        modal.style.display =
            "flex";

    }



    // =================================
    // APPROVE BUTTON
    // =================================

    const approveBtn =
        document.querySelector(
            ".approve-btn"
        );



    // =================================
    // REJECT BUTTON
    // =================================

    const rejectBtn =
        document.querySelector(
            ".reject-btn"
        );



    // =================================
    // PENDING DEPOSIT
    // =================================

    if(deposit.status === "Pending"){


        if(approveBtn){

            approveBtn.style.display =
                "inline-block";


            // Remove old handler

            approveBtn.onclick = null;


            // Add new handler

            approveBtn.onclick =
                function(){

                    approveDeposit(
                        deposit.id,
                        approveBtn,
                        rejectBtn
                    );

                };

        }



        if(rejectBtn){

            rejectBtn.style.display =
                "inline-block";


            // Remove old handler

            rejectBtn.onclick = null;


            // Add new handler

            rejectBtn.onclick =
                function(){

                    rejectDeposit(
                        deposit.id,
                        rejectBtn,
                        approveBtn
                    );

                };

        }

    }



    // =================================
    // APPROVED / REJECTED
    // =================================

    else{


        if(approveBtn){

            approveBtn.style.display =
                "none";

            approveBtn.onclick = null;

        }


        if(rejectBtn){

            rejectBtn.style.display =
                "none";

            rejectBtn.onclick = null;

        }

    }

}



// =====================================
// APPROVE DEPOSIT (calls the real RPC)
// =====================================

function approveDeposit(id, button, otherButton){

    const done = KTUI.busy(button, "Approving...", [otherButton]);

    sb.rpc("approve_deposit", { p_deposit_id: id })

        .then(({ error }) => {

            done();

            if(error){

                KTUI.notify("Failed to approve deposit: " + error.message);

                return;

            }

            closeDepositReview();

            showDepositTab("pending");

            loadDeposits();

            KTUI.success("Deposit approved successfully.");

            console.log("Deposit approved:", id);

        });

}



// =====================================
// REJECT DEPOSIT (calls the real RPC)
// =====================================

function rejectDeposit(id, button, otherButton){

    const done = KTUI.busy(button, "Rejecting...", [otherButton]);

    sb.rpc("reject_deposit", { p_deposit_id: id })

        .then(({ error }) => {

            done();

            if(error){

                KTUI.notify("Failed to reject deposit: " + error.message);

                return;

            }

            closeDepositReview();

            showDepositTab("pending");

            loadDeposits();

            KTUI.success("Deposit rejected.");

            console.log("Deposit rejected:", id);

        });

}



// =====================================
// CLOSE DEPOSIT REVIEW MODAL
// =====================================

function closeDepositReview(){

    const modal =
        document.getElementById(
            "depositModal"
        );


    if(modal){

        modal.style.display =
            "none";

    }

}



// =====================================
// CLOSE MODAL WHEN CLICKING OUTSIDE
// =====================================

window.addEventListener(
    "click",
    function(e){

        const modal =
            document.getElementById(
                "depositModal"
            );


        if(
            modal &&
            e.target === modal
        ){

            closeDepositReview();

        }

    }
);


// =================================
// COPY TRANSACTION ID (Deposit Review)
// =================================

function copyDepositTransaction(){

    const el =
        document.getElementById(
            "review-transaction"
        );

    const btn =
        document.getElementById(
            "review-transaction-copy"
        );

    const text =
        el ? el.textContent.trim() : "";

    if(!text || text === "—") return;

    const done = function(){

        if(btn){

            btn.innerHTML =
                '<i class="fa-solid fa-check"></i>';

            setTimeout(function(){
                btn.innerHTML =
                    '<i class="fa-regular fa-copy"></i>';
            }, 1500);

        }

        if(window.KTUI && KTUI.toast){
            KTUI.toast("Transaction ID copied", "success");
        }

    };

    const fallback = function(){

        try{

            const ta =
                document.createElement("textarea");

            ta.value = text;
            ta.style.cssText =
                "position:fixed;top:0;left:0;opacity:0";

            document.body.appendChild(ta);
            ta.focus();
            ta.select();

            const ok =
                document.execCommand("copy");

            document.body.removeChild(ta);

            if(ok) done();

        }catch(e){}

    };

    if(navigator.clipboard && navigator.clipboard.writeText){

        navigator.clipboard.writeText(text)
            .then(done)
            .catch(fallback);

    }else{

        fallback();

    }

}
