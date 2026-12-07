/* lazy_srv.c — сервер, который вызывает listen(),
   но не вызывает accept(). Запуск: ./lazy_srv порт очередь */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <arpa/inet.h>
#include <sys/socket.h>

int main(int argc, char *argv[])
{
    if (argc < 3) {
        fprintf(stderr, "usage: %s port backlog\n", argv[0]);
        return 1;
    }
    int sfd = socket(AF_INET, SOCK_STREAM, 0);
    struct sockaddr_in addr;
    memset(&addr, 0, sizeof(addr));
    addr.sin_family = AF_INET;
    addr.sin_addr.s_addr = htonl(INADDR_LOOPBACK); /* 127.0.0.1 */
    addr.sin_port = htons(atoi(argv[1]));
    if (bind(sfd, (struct sockaddr *) &addr,
             sizeof(addr)) == -1) {
        perror("bind");
        return 1;
    }
    listen(sfd, atoi(argv[2]));
    setvbuf(stdout, NULL, _IONBF, 0);
    printf("listen() вернул управление, accept() не вызываем\n");
    pause();                     /* ждать сигнала (Ctrl+C) */
    return 0;
}
