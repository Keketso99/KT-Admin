// =========================================================
// KT ADMIN — USDT NETWORK LABEL
// The network (e.g. TRC-20) is set in Deposits > Payments. Every deposit,
// withdrawal and linked address remembers the network it was made under
// (column "network"). Records made before that existed have no network
// stored and were all TRC-20, so an empty value means TRC-20.
// =========================================================

window.KTNetwork = {

    LEGACY: "TRC-20",

    // "USDT (TRC-20)" for a USDT record, the plain label for the others
    label: function(method, recordNetwork){

        var plain = { mpesa: "M-Pesa", ecocash: "EcoCash", standard_bank: "Standard Bank", fnb_bank: "FNB Bank" };

        if(method === "usdt_trc20"){
            return "USDT (" + (String(recordNetwork || "").trim() || this.LEGACY) + ")";
        }

        return plain[method] || method;

    },

    // What the user linked for this method: wallet address / mobile number / account number
    linkedLabel: function(method){

        if(method === "usdt_trc20") return "Wallet address";
        if(method === "mpesa" || method === "ecocash") return "Mobile number";
        if(method === "standard_bank" || method === "fnb_bank") return "Account number";
        return "Account details";

    },

    // Lists a table (newest first) including the saved-at-creation detail columns.
    // If those columns do not exist yet (SQL not run), falls back to the old column list.
    listWithSnapshot: function(table, baseCols, snapCols){

        function q(cols){ return sb.from(table).select(cols).order("created_at", { ascending: false }); }

        return q(baseCols + ", " + snapCols).then(function(res){
            if(res && res.error){ return q(baseCols); }
            return res;
        });

    },

    // Looks up the user's linked detail for a method and hands the text to cb(text)
    loadLinked: function(userId, method, cb){

        if(!userId || !method){ cb("—"); return; }

        sb.from("payment_methods")
            .select("account_details, removed_at")
            .eq("user_id", userId)
            .eq("method", method)
            .limit(1)
            .then(function(res){

                if(res.error){ cb("—"); return; }

                var row = res.data && res.data[0];
                if(!row || !row.account_details){ cb("Not linked"); return; }

                cb(row.account_details + (row.removed_at ? " (removed)" : ""));

            }, function(){ cb("—"); });

    }

};
