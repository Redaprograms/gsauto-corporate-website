#!/bin/bash
# Saves the company mailbox password on the server, so the website's inquiry
# form and bids can send email (Exmail, xiangaolong@guangshengqiche.cn).
# The password is typed here, hidden, and goes straight to the server.
#   bash scripts/mail-password.sh
# Without this computer: in the Tencent Cloud console press 登录 on the server
# and run the part between the quotes below.
ssh -t -i ~/.ssh/gsauto_server -o IdentitiesOnly=yes ubuntu@43.161.206.169 'read -rsp "Exmail password / 邮箱密码: " P; echo; sudo sed -i "/^SMTP_PASSWORD=/d" /etc/gsauto/env; echo "SMTP_PASSWORD=$P" | sudo tee -a /etc/gsauto/env >/dev/null; unset P; sudo systemctl restart gsauto && echo "OK saved / 已保存"'
