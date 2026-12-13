const WebSocket = require('ws');
const port = process.env.PORT || 8080;
const wss = new WebSocket.Server({ port: port });

let players = {};

console.log(`SHADXU Online Server is running on port ${port}`);

wss.on('connection', (ws) => {
    const playerId = 'player_' + Math.floor(Math.random() * 100000);
    players[playerId] = { id: playerId, role: 'GUEST', x: 0, y: 0, z: 0 };

    // ئاگادارکردنەوەی مۆبایلەکە کە سکریپت بۆ هەمووان (Host + Guest) کراوەیە
    ws.send(JSON.stringify({
        type: 'WELCOME',
        id: playerId,
        allowHostScripts: true,
        allowGuestScripts: true,
        serverName: 'SHADXU ROLEPLAY',
        onlineCount: Object.keys(players).length
    }));

    ws.on('message', (message) => {
        try {
            const data = JSON.parse(message);

            // دیاریکردنی خاوەن ڕووم یان میوان
            if (data.type === 'SET_ROLE') {
                players[playerId].role = data.isHost ? 'HOST' : 'GUEST';
            }

            // گواستنەوەی جوڵە و شوێنی یاریزانەکان
            if (data.type === 'PLAYER_MOVE') {
                players[playerId].x = data.x;
                players[playerId].y = data.y;
                players[playerId].z = data.z;
                broadcast(ws, { type: 'UPDATE_PLAYER', id: playerId, x: data.x, y: data.y, z: data.z });
            }

            // جێبەجێکردن و هاوبەشکردنی هەموو سکریپتەکان بۆ Host و Guest بەبێ هیچ سنوورێک
            if (data.type === 'RUN_SCRIPT') {
                broadcastAll({
                    type: 'SYNC_SCRIPT',
                    senderId: playerId,
                    senderRole: players[playerId].role,
                    scriptName: data.scriptName || 'custom_script',
                    action: data.action,
                    payload: data.payload
                });
            }

        } catch (err) {
            console.log('Invalid data received');
        }
    });

    ws.on('close', () => {
        delete players[playerId];
        broadcastAll({ type: 'PLAYER_LEFT', id: playerId });
    });
});

function broadcast(sender, data) {
    wss.clients.forEach((client) => {
        if (client !== sender && client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify(data));
        }
    });
}

function broadcastAll(data) {
    wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify(data));
        }
    });
}
