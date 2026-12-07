/* echo_srv.c — последовательный TCP эхо-сервер.
   Запуск: ./echo_srv порт */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <arpa/inet.h>
#include <sys/socket.h>

int main(int argc, char *argv[])
{
    if (argc < 2) {
        fprintf(stderr, "usage: %s port\n", argv[0]);
        return 1;
    }
    int sfd = socket(AF_INET, SOCK_STREAM, 0);
    int on = 1;
    setsockopt(sfd, SOL_SOCKET, SO_REUSEADDR, &on, sizeof(on));

    struct sockaddr_in addr;
    memset(&addr, 0, sizeof(addr));
    addr.sin_family = AF_INET;
    addr.sin_addr.s_addr = htonl(INADDR_ANY);
    addr.sin_port = htons(atoi(argv[1]));
    if (bind(sfd, (struct sockaddr *) &addr, sizeof(addr)) == -1
        || listen(sfd, 5) == -1) {         /* очередь из 5 */
        perror("bind/listen");
        return 1;
    }
    setvbuf(stdout, NULL, _IONBF, 0);      /* вывод без буфера */
    printf("сервер слушает порт %s\n", argv[1]);

    for (;;) {
        struct sockaddr_in cli;
        socklen_t len = sizeof(cli);
        int cfd = accept(sfd, (struct sockaddr *) &cli, &len);
        if (cfd == -1) {
            perror("accept");
            continue;
        }
        printf("accept(): клиент %s:%d, новый дескриптор %d\n",
               inet_ntoa(cli.sin_addr), ntohs(cli.sin_port), cfd);
        char buf[256];
        ssize_t n;
        long total = 0;
        while ((n = recv(cfd, buf, sizeof(buf), 0)) > 0) {
            send(cfd, buf, n, 0);          /* вернуть данные */
            total += n;
        }
        printf("клиент отключился, принято %ld байт\n", total);
        close(cfd);                        /* закрыть */
    }
}
