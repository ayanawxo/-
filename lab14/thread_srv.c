/* thread_srv.c — TCP эхо-сервер: один поток на клиента.
   Запуск: ./thread_srv порт
   Сборка: gcc -Wall -pthread -o thread_srv thread_srv.c */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <pthread.h>
#include <arpa/inet.h>
#include <sys/socket.h>

struct client {
    int fd;
    struct sockaddr_in addr;
};

static void *serve(void *arg)
{
    struct client *c = arg;
    char buf[256];
    ssize_t n;
    long total = 0;

    while ((n = recv(c->fd, buf, sizeof(buf), 0)) > 0) {
        send(c->fd, buf, n, 0);
        total += n;
    }
    printf("поток: клиент %s:%d отключился, принято %ld байт\n",
           inet_ntoa(c->addr.sin_addr), ntohs(c->addr.sin_port), total);
    close(c->fd);
    free(c);
    return NULL;
}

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
        || listen(sfd, 5) == -1) {
        perror("bind/listen");
        return 1;
    }
    setvbuf(stdout, NULL, _IONBF, 0);
    printf("сервер слушает порт %s\n", argv[1]);

    for (;;) {
        struct client *c = malloc(sizeof(*c));
        socklen_t len = sizeof(c->addr);
        c->fd = accept(sfd, (struct sockaddr *) &c->addr, &len);
        if (c->fd == -1) {
            perror("accept");
            free(c);
            continue;
        }
        printf("accept(): клиент %s:%d, дескриптор %d\n",
               inet_ntoa(c->addr.sin_addr), ntohs(c->addr.sin_port), c->fd);
        pthread_t tid;
        if (pthread_create(&tid, NULL, serve, c) != 0) {
            perror("pthread_create");
            close(c->fd);
            free(c);
            continue;
        }
        pthread_detach(tid);       /* поток освободит ресурсы сам */
    }
}
