@echo off
setlocal
start "FlowOps Backend" cmd /k "cd /d %~dp0mvp\backend && mvn spring-boot:run"
timeout /t 3 >nul
start "FlowOps Frontend" cmd /k "cd /d %~dp0mvp\frontend && npm.cmd install && npm.cmd run dev"
echo FlowOps is starting. Frontend: http://localhost:5175
