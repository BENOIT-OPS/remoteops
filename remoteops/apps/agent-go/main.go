package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"net/url"
	"os"
	"os/signal"
	"strings"
	"time"

	"github.com/gorilla/websocket"
)

type enrollRequest struct {
	EnrollmentKey string `json:"enrollmentKey"`
	Hostname      string `json:"hostname"`
	OSVersion     string `json:"osVersion"`
}

type enrollResponse struct {
	MachineID string `json:"machineId"`
	Token     string `json:"token"`
}

func main() {
	apiBase := strings.TrimSuffix(os.Getenv("REMOTEOPS_API"), "/")
	if apiBase == "" {
		apiBase = "http://localhost:3000"
	}
	key := os.Getenv("REMOTEOPS_ENROLLMENT_KEY")
	if key == "" {
		log.Fatal("REMOTEOPS_ENROLLMENT_KEY requis (identique à AGENT_ENROLLMENT_KEY côté serveur)")
	}

	host, err := os.Hostname()
	if err != nil {
		host = "unknown-host"
	}
	osVer := os.Getenv("REMOTEOPS_OS")
	if osVer == "" {
		osVer = "windows-go-agent"
	}

	out, err := enroll(apiBase, key, host, osVer)
	if err != nil {
		log.Fatalf("enroll: %v", err)
	}
	log.Printf("Enrôlé — machineId=%s", out.MachineID)

	wsBase := httpToWs(apiBase) + "/ws/agent?token=" + url.QueryEscape(out.Token)
	conn, _, err := websocket.DefaultDialer.Dial(wsBase, nil)
	if err != nil {
		log.Fatalf("websocket: %v", err)
	}
	defer conn.Close()
	log.Println("WebSocket agent connecté — présence temps réel active")

	done := make(chan struct{})
	go func() {
		for {
			if _, _, err := conn.ReadMessage(); err != nil {
				log.Println("read:", err)
				close(done)
				return
			}
		}
	}()

	tick := time.NewTicker(20 * time.Second)
	defer tick.Stop()

	sig := make(chan os.Signal, 1)
	signal.Notify(sig, os.Interrupt)

	for {
		select {
		case <-tick.C:
			if err := conn.WriteJSON(map[string]string{"type": "heartbeat"}); err != nil {
				log.Println("heartbeat write:", err)
				return
			}
		case <-sig:
			log.Println("Arrêt demandé")
			return
		case <-done:
			return
		}
	}
}

func enroll(base, key, host, osVer string) (*enrollResponse, error) {
	body, err := json.Marshal(enrollRequest{
		EnrollmentKey: key,
		Hostname:      host,
		OSVersion:     osVer,
	})
	if err != nil {
		return nil, err
	}
	res, err := http.Post(base+"/agents/enroll", "application/json", bytes.NewReader(body))
	if err != nil {
		return nil, err
	}
	defer res.Body.Close()
	raw, _ := io.ReadAll(res.Body)
	if res.StatusCode < 200 || res.StatusCode >= 300 {
		return nil, fmt.Errorf("HTTP %d: %s", res.StatusCode, string(raw))
	}
	var out enrollResponse
	if err := json.Unmarshal(raw, &out); err != nil {
		return nil, err
	}
	if out.Token == "" {
		return nil, fmt.Errorf("réponse enroll sans token")
	}
	return &out, nil
}

func httpToWs(base string) string {
	b := strings.TrimPrefix(base, "http://")
	b = strings.TrimPrefix(b, "https://")
	if strings.HasPrefix(base, "https://") {
		return "wss://" + b
	}
	return "ws://" + b
}
