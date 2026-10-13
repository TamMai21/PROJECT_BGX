import React, { useState, useEffect } from "react";
import { Card, ListGroup } from "react-bootstrap";
import { getRfidWebSocketUrl } from "../util/rfidWebSocket";

function RFIDReader() {
  const [uid, setUid] = useState("");
  const [mode, setMode] = useState("");
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    const ws = new WebSocket(getRfidWebSocketUrl());

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      setUid(data.uid);
      setMode(data.mode);
      setLogs((prevLogs) => [...prevLogs, data]);
    };

    ws.onclose = () => console.log("WebSocket disconnected");
    ws.onerror = (error) => console.error("WebSocket error:", error);

    return () => ws.close();
  }, []);

  return (
    <Card>
      <Card.Header>RFID Reader</Card.Header>
      <Card.Body>
        <Card.Text>
          <strong>Current UID:</strong> {uid || "No UID Read"}
        </Card.Text>
        <Card.Text>
          <strong>Mode:</strong> {mode || "Unknown"}
        </Card.Text>
      </Card.Body>
      <ListGroup variant="flush">
        <ListGroup.Item>
          <strong>Logs:</strong>
        </ListGroup.Item>
        {logs.map((log, index) => (
          <ListGroup.Item key={index}>
            UID: {log.uid}, Mode: {log.mode}
          </ListGroup.Item>
        ))}
      </ListGroup>
    </Card>
  );
}

export default RFIDReader;
