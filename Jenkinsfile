pipeline {
    agent any

    environment {
        IMAGE_NAME     = 'blue-green-app'
        STATE_FILE     = '/var/lib/jenkins/active_slot'
        NGINX_UPSTREAM = '/etc/nginx/conf.d/blue-green-upstream.conf'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Build Image') {
            steps {
                sh "docker build -t ${IMAGE_NAME}:${BUILD_NUMBER} ."
            }
        }

        stage('Determine Target Slot') {
            steps {
                script {
                    def active = fileExists(env.STATE_FILE) ? readFile(env.STATE_FILE).trim() : 'blue'
                    env.ACTIVE_SLOT = active
                    env.TARGET_SLOT = (active == 'blue') ? 'green' : 'blue'
                    env.ACTIVE_PORT = (active == 'blue') ? '8081' : '8082'
                    env.TARGET_PORT = (active == 'blue') ? '8082' : '8081'
                }
            }
        }

        stage('Deploy Alongside Active') {
            steps {
                sh """
                    docker rm -f app-${TARGET_SLOT} || true
                    docker run -d --name app-${TARGET_SLOT} \
                      -e APP_COLOR=${TARGET_SLOT} \
                      -e APP_VERSION=${BUILD_NUMBER} \
                      -p 127.0.0.1:${TARGET_PORT}:3000 \
                      ${IMAGE_NAME}:${BUILD_NUMBER}
                """
            }
        }

        stage('Smoke Tests') {
            steps {
                sh """
                    set -e
                    for i in \$(seq 1 15); do
                        if curl -fsS http://127.0.0.1:${TARGET_PORT}/health > /dev/null; then
                            break
                        fi
                        sleep 2
                    done
                    curl -fsS http://127.0.0.1:${TARGET_PORT}/health
                """
            }
        }

        stage('Switch Traffic') {
            steps {
                sh """
                    set -e
                    printf 'upstream app_active {\\n    server 127.0.0.1:%s;\\n}\\n' "${TARGET_PORT}" | \
                      sudo tee ${NGINX_UPSTREAM} > /dev/null
                    sudo nginx -t
                    sudo systemctl reload nginx
                    echo "${TARGET_SLOT}" > ${STATE_FILE}
                """
            }
        }
    }

    post {
        failure {
            script {
                if (env.ACTIVE_SLOT && env.ACTIVE_PORT) {
                    sh """
                        printf 'upstream app_active {\\n    server 127.0.0.1:%s;\\n}\\n' "${ACTIVE_PORT}" | \
                          sudo tee ${NGINX_UPSTREAM} > /dev/null
                        sudo nginx -t || true
                        sudo systemctl reload nginx || true
                        docker rm -f app-${TARGET_SLOT} || true
                    """
                }
            }
        }
    }
}
