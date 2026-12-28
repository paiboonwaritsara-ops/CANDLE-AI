@echo off
cd /d "%~dp0"
python bridge.py --diagnostic --samples 10
pause
